import type { OutboxItem } from '#shared/schemas/sync.schema'
import { computeOutboxBackoffMs, MAX_OUTBOX_RETRIES } from './outbox-helpers'

interface HttpErrorShape {
  statusCode?: number
  status?: number
  data?: {
    message?: string
    serverSnapshot?: Record<string, unknown>
    data?: {
      message?: string
      serverSnapshot?: Record<string, unknown>
    }
  }
  message?: string
}

function extractHttpStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') {
    return undefined
  }
  const candidate = error as HttpErrorShape
  return candidate.statusCode ?? candidate.status
}

function extractConflictSnapshot(error: unknown): Record<string, unknown> | null {
  if (!error || typeof error !== 'object') {
    return null
  }
  const candidate = error as HttpErrorShape
  return candidate.data?.serverSnapshot ?? candidate.data?.data?.serverSnapshot ?? null
}

function extractTransportErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Falha ao sincronizar com o servidor.'
  }
  const candidate = error as HttpErrorShape
  return (
    candidate.data?.message ??
    candidate.data?.data?.message ??
    (typeof candidate.message === 'string' && !candidate.message.startsWith('[')
      ? candidate.message
      : 'Falha ao sincronizar com o servidor.')
  )
}

export async function sendOutboxItemToServer(item: OutboxItem): Promise<void> {
  const base = item.entityType === 'trip' ? '/api/trips' : '/api/expenses'
  if (item.operation === 'create') {
    await $fetch(base, { method: 'POST', body: { ...item.payload, clientId: item.id } })
    return
  }
  if (!item.serverId) {
    throw new Error('Identificador de servidor ausente para atualização ou exclusão.')
  }
  if (item.operation === 'update') {
    await $fetch(`${base}/${item.serverId}`, {
      method: 'PUT',
      body: {
        ...item.payload,
        ...(item.expectedUpdatedAt ? { expectedUpdatedAt: item.expectedUpdatedAt } : {}),
      },
    })
    return
  }
  await $fetch(`${base}/${item.serverId}`, {
    method: 'DELETE',
    ...(item.expectedUpdatedAt ? { query: { expectedUpdatedAt: item.expectedUpdatedAt } } : {}),
  })
}

async function scheduleOutboxRetry(
  item: OutboxItem,
  error: unknown,
  putOutboxItem: (entry: OutboxItem) => Promise<void>,
): Promise<void> {
  const nowIso = new Date().toISOString()
  const nextRetryCount = item.retryCount + 1
  if (nextRetryCount >= MAX_OUTBOX_RETRIES) {
    await putOutboxItem({
      ...item,
      status: 'erro',
      retryCount: nextRetryCount,
      nextRetryAt: null,
      lastError: extractTransportErrorMessage(error),
      updatedAt: nowIso,
    })
    return
  }
  const delayMs = computeOutboxBackoffMs(nextRetryCount)
  await putOutboxItem({
    ...item,
    status: 'pendente',
    retryCount: nextRetryCount,
    nextRetryAt: new Date(Date.now() + delayMs).toISOString(),
    lastError: extractTransportErrorMessage(error),
    updatedAt: nowIso,
  })
}

export async function handleOutboxSendFailure(
  item: OutboxItem,
  error: unknown,
  putOutboxItem: (entry: OutboxItem) => Promise<void>,
): Promise<'stop' | 'continue'> {
  const status = extractHttpStatusCode(error)
  const nowIso = new Date().toISOString()

  if (status === 401) {
    await putOutboxItem({ ...item, status: 'pendente', updatedAt: nowIso })
    return 'stop'
  }
  if (status === 409) {
    await putOutboxItem({
      ...item,
      status: 'conflito',
      conflictSnapshot: extractConflictSnapshot(error),
      lastError: extractTransportErrorMessage(error),
      updatedAt: nowIso,
    })
    return 'continue'
  }
  if (status === 400 || status === 404 || status === 422) {
    await putOutboxItem({
      ...item,
      status: 'erro',
      lastError: extractTransportErrorMessage(error),
      updatedAt: nowIso,
    })
    return 'continue'
  }
  await scheduleOutboxRetry(item, error, putOutboxItem)
  return 'continue'
}
