import type { OutboxEntityType, OutboxItem } from '#shared/schemas/sync.schema'

export const MAX_OUTBOX_RETRIES = 5
const BASE_BACKOFF_MS = 2_000
const MAX_BACKOFF_MS = 60_000

export type CoalesceResult =
  { action: 'put'; item: OutboxItem } | { action: 'delete'; deleteId: string }

function readCryptoUnitSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buffer = new Uint32Array(1)
    crypto.getRandomValues(buffer)
    return (buffer[0] ?? 0) / 2 ** 32
  }
  return 0.5
}

/**
 * Calcula espera exponencial com jitter (±15%) respeitando teto de 60s.
 */
export function computeOutboxBackoffMs(retryCount: number, jitterSeed?: number): number {
  const safeRetry = Math.max(1, retryCount)
  const rawMs = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** (safeRetry - 1))
  const resolvedSeed = jitterSeed ?? readCryptoUnitSeed()
  const jitterFactor = 0.85 + Math.min(1, Math.max(0, resolvedSeed)) * 0.3
  return Math.round(rawMs * jitterFactor)
}

function matchesTarget(item: OutboxItem, incoming: OutboxItem): boolean {
  if (item.driverId !== incoming.driverId || item.entityType !== incoming.entityType) {
    return false
  }
  if (item.status === 'sincronizado' || item.status === 'conflito') {
    return false
  }
  if (incoming.localTempId !== undefined && item.localTempId === incoming.localTempId) {
    return true
  }
  return incoming.serverId !== undefined && item.serverId === incoming.serverId
}

/**
 * Aplica regras de coalescência FIFO antes de gravar nova operação na outbox.
 */
export function coalesceOutboxItems(
  existingItems: readonly OutboxItem[],
  incoming: OutboxItem,
): CoalesceResult {
  const existing = existingItems.find((item) => matchesTarget(item, incoming))
  if (!existing) {
    return { action: 'put', item: incoming }
  }

  if (existing.operation === 'create' && incoming.operation === 'delete') {
    return { action: 'delete', deleteId: existing.id }
  }

  if (existing.operation === 'create' && incoming.operation === 'update') {
    return {
      action: 'put',
      item: {
        ...existing,
        payload: incoming.payload,
        status: 'pendente',
        retryCount: 0,
        nextRetryAt: null,
        lastError: null,
        updatedAt: incoming.updatedAt,
      },
    }
  }

  return {
    action: 'put',
    item: {
      ...existing,
      operation: incoming.operation,
      payload: incoming.operation === 'delete' ? undefined : incoming.payload,
      expectedUpdatedAt: existing.expectedUpdatedAt ?? incoming.expectedUpdatedAt ?? null,
      status: 'pendente',
      retryCount: 0,
      nextRetryAt: null,
      lastError: null,
      updatedAt: incoming.updatedAt,
    },
  }
}

/**
 * Ordena itens pendentes em FIFO estrito, priorizando viagens antes de despesas no mesmo instante.
 */
export function sortOutboxFifo(items: readonly OutboxItem[]): OutboxItem[] {
  const entityWeight: Record<OutboxEntityType, number> = { trip: 0, expense: 1 }
  return [...items].sort((a, b) => {
    const timeDiff = a.createdAt.localeCompare(b.createdAt)
    if (timeDiff !== 0) {
      return timeDiff
    }
    return entityWeight[a.entityType] - entityWeight[b.entityType]
  })
}

/**
 * Verifica se um item pendente está elegível para tentativa no instante atual.
 */
export function isOutboxItemEligible(item: OutboxItem, nowIso: string): boolean {
  if (item.status !== 'pendente') {
    return false
  }
  if (!item.nextRetryAt) {
    return true
  }
  return item.nextRetryAt <= nowIso
}
