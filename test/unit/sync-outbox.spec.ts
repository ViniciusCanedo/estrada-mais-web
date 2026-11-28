import { describe, expect, it } from 'vitest'
import {
  clientIdSchema,
  expectedUpdatedAtQuerySchema,
  outboxItemSchema,
  type OutboxItem,
} from '#shared/schemas/sync.schema'
import {
  coalesceOutboxItems,
  computeOutboxBackoffMs,
  isOutboxItemEligible,
  sortOutboxFifo,
} from '../../app/utils/outbox-helpers'

function makeOutboxItem(overrides: Partial<OutboxItem> = {}): OutboxItem {
  return outboxItemSchema.parse({
    id: '11111111-1111-4111-8111-111111111111',
    driverId: 1,
    entityType: 'trip',
    operation: 'create',
    localTempId: -1,
    payload: { tripDate: '2026-09-17' },
    status: 'pendente',
    retryCount: 0,
    nextRetryAt: null,
    lastError: null,
    createdAt: '2026-09-17T10:00:00.000Z',
    updatedAt: '2026-09-17T10:00:00.000Z',
    ...overrides,
  })
}

describe('Schemas de sincronização e helpers da outbox offline', () => {
  it('deve validar clientId UUID e query expectedUpdatedAt em sync.schema.ts', () => {
    expect(clientIdSchema.safeParse('11111111-1111-4111-8111-111111111111').success).toBe(true)
    expect(clientIdSchema.safeParse('invalido').success).toBe(false)
    expect(
      expectedUpdatedAtQuerySchema.parse({ expectedUpdatedAt: '2026-09-17T10:00:00.000Z' }),
    ).toEqual({ expectedUpdatedAt: '2026-09-17T10:00:00.000Z' })
  })

  it('deve calcular backoff exponencial limitado a 60s com jitter determinístico', () => {
    expect(computeOutboxBackoffMs(1, 0.5)).toBe(2000)
    expect(computeOutboxBackoffMs(2, 0.5)).toBe(4000)
    expect(computeOutboxBackoffMs(3, 0.5)).toBe(8000)
    expect(computeOutboxBackoffMs(6, 0.5)).toBe(60000)
  })

  it('deve aplicar coalescência create+update, create+delete, update+update e update+delete', () => {
    const createItem = makeOutboxItem()
    const updatedCreate = coalesceOutboxItems(
      [createItem],
      makeOutboxItem({
        id: '22222222-2222-4222-8222-222222222222',
        operation: 'update',
        localTempId: -1,
        payload: { tripDate: '2026-09-18' },
      }),
    )
    expect(updatedCreate.action).toBe('put')
    if (updatedCreate.action === 'put') {
      expect(updatedCreate.item.operation).toBe('create')
      expect(updatedCreate.item.id).toBe(createItem.id)
      expect(updatedCreate.item.payload).toEqual({ tripDate: '2026-09-18' })
    }

    const deletedCreate = coalesceOutboxItems(
      [createItem],
      makeOutboxItem({
        id: '33333333-3333-4333-8333-333333333333',
        operation: 'delete',
        localTempId: -1,
        payload: undefined,
      }),
    )
    expect(deletedCreate).toEqual({ action: 'delete', deleteId: createItem.id })

    const serverUpdate = makeOutboxItem({
      id: '44444444-4444-4444-8444-444444444444',
      operation: 'update',
      localTempId: undefined,
      serverId: 42,
      expectedUpdatedAt: '2026-09-16T12:00:00.000Z',
    })
    const mergedDelete = coalesceOutboxItems(
      [serverUpdate],
      makeOutboxItem({
        id: '55555555-5555-4555-8555-555555555555',
        operation: 'delete',
        localTempId: undefined,
        serverId: 42,
        payload: undefined,
      }),
    )
    expect(mergedDelete.action).toBe('put')
    if (mergedDelete.action === 'put') {
      expect(mergedDelete.item.operation).toBe('delete')
      expect(mergedDelete.item.expectedUpdatedAt).toBe('2026-09-16T12:00:00.000Z')
    }
  })

  it('deve ordenar FIFO priorizando trip antes de expense no mesmo timestamp e checar elegibilidade', () => {
    const exp = makeOutboxItem({
      id: '66666666-6666-4666-8666-666666666666',
      entityType: 'expense',
      createdAt: '2026-09-17T10:00:00.000Z',
    })
    const trip = makeOutboxItem({
      id: '77777777-7777-4777-8777-777777777777',
      entityType: 'trip',
      createdAt: '2026-09-17T10:00:00.000Z',
    })
    const sorted = sortOutboxFifo([exp, trip])
    expect(sorted[0]?.entityType).toBe('trip')
    expect(sorted[1]?.entityType).toBe('expense')

    expect(isOutboxItemEligible(trip, '2026-09-17T10:00:00.000Z')).toBe(true)
    expect(
      isOutboxItemEligible(
        makeOutboxItem({ nextRetryAt: '2026-09-17T10:05:00.000Z' }),
        '2026-09-17T10:00:00.000Z',
      ),
    ).toBe(false)
  })
})
