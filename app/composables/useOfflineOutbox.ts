import { computed, ref, type ComputedRef, type Ref } from 'vue'
import { expensePayloadSchema } from '#shared/schemas/expense.schema'
import {
  outboxItemSchema,
  type OutboxEntityType,
  type OutboxItem,
  type OutboxOperation,
} from '#shared/schemas/sync.schema'
import { tripPayloadSchema } from '#shared/schemas/trip.schema'
import { coalesceOutboxItems, isOutboxItemEligible, sortOutboxFifo } from '../utils/outbox-helpers'
import { handleOutboxSendFailure, sendOutboxItemToServer } from '../utils/outbox-transport'
import { useOfflineStorage, type OfflineStorageClient } from './useOfflineStorage'

export interface EnqueueOutboxInput {
  driverId: number
  entityType: OutboxEntityType
  operation: OutboxOperation
  localTempId?: number
  serverId?: number
  payload?: Record<string, unknown>
  expectedUpdatedAt?: string | null
  previousSnapshot?: Record<string, unknown> | null
  clientId?: string
}

export interface OfflineOutboxState {
  items: Ref<OutboxItem[]>
  isSyncing: Ref<boolean>
  revision: Ref<number>
  pendingCount: ComputedRef<number>
  errorCount: ComputedRef<number>
  conflictCount: ComputedRef<number>
  loadForDriver: (driverId: number) => Promise<OutboxItem[]>
  enqueue: (input: EnqueueOutboxInput) => Promise<OutboxItem | null>
  drain: (driverId: number, canSync: () => boolean) => Promise<void>
  retryItem: (driverId: number, itemId: string) => Promise<void>
  discardItem: (driverId: number, itemId: string) => Promise<void>
  resolveConflict: (
    driverId: number,
    itemId: string,
    resolution: 'overwrite_server' | 'keep_server',
  ) => Promise<OutboxItem | null>
}

interface OutboxRefs {
  items: Ref<OutboxItem[]>
  isSyncing: Ref<boolean>
  revision: Ref<number>
}

let activeDrainPromise: Promise<void> | null = null
let nextLocalTempSeq = -1

function allocateLocalTempId(existing: readonly OutboxItem[]): number {
  const minExisting = existing.reduce(
    (min, item) =>
      item.localTempId !== undefined && item.localTempId < min ? item.localTempId : min,
    0,
  )
  nextLocalTempSeq = Math.min(nextLocalTempSeq, minExisting - 1)
  return nextLocalTempSeq--
}

function validateMutationPayload(
  entityType: OutboxEntityType,
  operation: OutboxOperation,
  payload?: Record<string, unknown>,
): Record<string, unknown> | undefined {
  if (operation === 'delete') {
    return undefined
  }
  if (!payload) {
    throw new Error('Payload obrigatório para criar ou atualizar registro offline.')
  }
  return entityType === 'trip'
    ? (tripPayloadSchema.parse(payload) as Record<string, unknown>)
    : (expensePayloadSchema.parse(payload) as Record<string, unknown>)
}

function createOutboxRefs(): OutboxRefs {
  if (typeof useState === 'function') {
    return {
      items: useState<OutboxItem[]>('estrada-outbox-items', () => []),
      isSyncing: useState<boolean>('estrada-outbox-syncing', () => false),
      revision: useState<number>('estrada-outbox-revision', () => 0),
    }
  }
  return { items: ref<OutboxItem[]>([]), isSyncing: ref(false), revision: ref(0) }
}

async function refreshDriverOutbox(
  storage: OfflineStorageClient,
  refs: OutboxRefs,
  driverId: number,
): Promise<OutboxItem[]> {
  const list = await storage.listOutboxByDriver(driverId)
  refs.items.value = list
  return list
}

async function enqueueOutboxEntry(
  storage: OfflineStorageClient,
  refs: OutboxRefs,
  input: EnqueueOutboxInput,
): Promise<OutboxItem | null> {
  const validatedPayload = validateMutationPayload(input.entityType, input.operation, input.payload)
  const existing = await storage.listOutboxByDriver(input.driverId)
  const nowIso = new Date().toISOString()
  const tempId =
    input.operation === 'create'
      ? (input.localTempId ?? allocateLocalTempId(existing))
      : input.localTempId

  const candidate = outboxItemSchema.parse({
    id: input.clientId ?? crypto.randomUUID(),
    driverId: input.driverId,
    entityType: input.entityType,
    operation: input.operation,
    ...(tempId !== undefined ? { localTempId: tempId } : {}),
    ...(input.serverId !== undefined ? { serverId: input.serverId } : {}),
    ...(validatedPayload !== undefined ? { payload: validatedPayload } : {}),
    expectedUpdatedAt: input.expectedUpdatedAt ?? null,
    previousSnapshot: input.previousSnapshot ?? null,
    status: 'pendente',
    retryCount: 0,
    nextRetryAt: null,
    lastError: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  })

  const coalesced = coalesceOutboxItems(existing, candidate)
  if (coalesced.action === 'delete') {
    await storage.deleteOutboxItem(coalesced.deleteId)
    await refreshDriverOutbox(storage, refs, input.driverId)
    refs.revision.value += 1
    return null
  }

  await storage.putOutboxItem(coalesced.item)
  await refreshDriverOutbox(storage, refs, input.driverId)
  refs.revision.value += 1
  return coalesced.item
}

async function processOutboxEntry(
  storage: OfflineStorageClient,
  item: OutboxItem,
): Promise<'stop' | 'continue'> {
  await storage.putOutboxItem({
    ...item,
    status: 'sincronizando',
    updatedAt: new Date().toISOString(),
  })
  try {
    await sendOutboxItemToServer(item)
    await storage.deleteOutboxItem(item.id)
    return 'continue'
  } catch (error: unknown) {
    return handleOutboxSendFailure(item, error, storage.putOutboxItem)
  }
}

async function drainOutboxQueue(
  storage: OfflineStorageClient,
  refs: OutboxRefs,
  driverId: number,
  canSync: () => boolean,
): Promise<void> {
  if (activeDrainPromise) {
    return activeDrainPromise
  }
  if (!canSync()) {
    return
  }

  activeDrainPromise = (async () => {
    refs.isSyncing.value = true
    try {
      const list = sortOutboxFifo(await storage.listOutboxByDriver(driverId))
      const nowIso = new Date().toISOString()
      for (const item of list) {
        if (!canSync()) {
          break
        }
        if (!isOutboxItemEligible(item, nowIso)) {
          continue
        }
        const outcome = await processOutboxEntry(storage, item)
        if (outcome === 'stop') {
          break
        }
      }
      await refreshDriverOutbox(storage, refs, driverId)
      refs.revision.value += 1
    } finally {
      refs.isSyncing.value = false
      activeDrainPromise = null
    }
  })()

  return activeDrainPromise
}

async function retryOutboxEntry(
  storage: OfflineStorageClient,
  refs: OutboxRefs,
  driverId: number,
  itemId: string,
): Promise<void> {
  const list = await storage.listOutboxByDriver(driverId)
  const target = list.find((entry) => entry.id === itemId)
  if (!target) {
    return
  }
  await storage.putOutboxItem({
    ...target,
    status: 'pendente',
    retryCount: 0,
    nextRetryAt: null,
    lastError: null,
    updatedAt: new Date().toISOString(),
  })
  await refreshDriverOutbox(storage, refs, driverId)
  refs.revision.value += 1
}

async function resolveOutboxEntryConflict(
  storage: OfflineStorageClient,
  refs: OutboxRefs,
  input: { driverId: number; itemId: string; resolution: 'overwrite_server' | 'keep_server' },
): Promise<OutboxItem | null> {
  const { driverId, itemId, resolution } = input
  const list = await storage.listOutboxByDriver(driverId)
  const target = list.find((entry) => entry.id === itemId)
  if (!target) {
    return null
  }
  if (resolution === 'keep_server') {
    await storage.deleteOutboxItem(itemId)
    await refreshDriverOutbox(storage, refs, driverId)
    refs.revision.value += 1
    return target
  }
  const serverUpdatedAt =
    typeof target.conflictSnapshot?.updatedAt === 'string'
      ? target.conflictSnapshot.updatedAt
      : null
  const updated: OutboxItem = {
    ...target,
    expectedUpdatedAt: serverUpdatedAt,
    conflictSnapshot: null,
    status: 'pendente',
    retryCount: 0,
    nextRetryAt: null,
    lastError: null,
    updatedAt: new Date().toISOString(),
  }
  await storage.putOutboxItem(updated)
  await refreshDriverOutbox(storage, refs, driverId)
  refs.revision.value += 1
  return updated
}

/**
 * Gerencia a fila de saída offline (outbox) com coalescência, FIFO, backoff e conflitos 409.
 */
export function useOfflineOutbox(): OfflineOutboxState {
  const storage = useOfflineStorage()
  const refs = createOutboxRefs()

  return {
    items: refs.items,
    isSyncing: refs.isSyncing,
    revision: refs.revision,
    pendingCount: computed(
      () =>
        refs.items.value.filter((i) => i.status === 'pendente' || i.status === 'sincronizando')
          .length,
    ),
    errorCount: computed(() => refs.items.value.filter((i) => i.status === 'erro').length),
    conflictCount: computed(() => refs.items.value.filter((i) => i.status === 'conflito').length),
    loadForDriver: (driverId) => refreshDriverOutbox(storage, refs, driverId),
    enqueue: (input) => enqueueOutboxEntry(storage, refs, input),
    drain: (driverId, canSync) => drainOutboxQueue(storage, refs, driverId, canSync),
    retryItem: (driverId, itemId) => retryOutboxEntry(storage, refs, driverId, itemId),
    discardItem: async (driverId, itemId) => {
      await storage.deleteOutboxItem(itemId)
      await refreshDriverOutbox(storage, refs, driverId)
      refs.revision.value += 1
    },
    resolveConflict: (driverId, itemId, resolution) =>
      resolveOutboxEntryConflict(storage, refs, { driverId, itemId, resolution }),
  }
}
