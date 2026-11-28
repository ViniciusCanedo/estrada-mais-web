import type {
  ExpenseDto,
  ExpenseListSummary,
  ExpensePayloadInput,
} from '#shared/schemas/expense.schema'
import type { OutboxItem, OutboxStatus } from '#shared/schemas/sync.schema'
import type { ApiItemResponse, ApiSuccessResponse } from '#shared/types/domain'
import { useOfflineOutbox } from '../composables/useOfflineOutbox'
import { EMPTY_EXPENSE_SUMMARY } from './expenses'

export type ExpenseRecord = ExpenseDto & {
  syncStatus?: OutboxStatus
  outboxId?: string
}

function isOfflineNetworkFailure(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true
  }
  if (!error || typeof error !== 'object') {
    return false
  }
  const candidate = error as { statusCode?: number; status?: number }
  return candidate.statusCode === undefined && candidate.status === undefined
}

function resolvePricePerLiter(payload: ExpensePayloadInput): number | null {
  if (
    payload.category !== 'combustivel' ||
    typeof payload.fuelLiters !== 'number' ||
    payload.fuelLiters <= 0
  ) {
    return null
  }
  return Number((payload.amountReais / payload.fuelLiters).toFixed(2))
}

function buildOptimisticExpense(input: {
  driverId: number
  id: number
  payload: ExpensePayloadInput
  syncStatus?: OutboxStatus
  outboxId?: string
}): ExpenseRecord {
  const { driverId, id, payload, syncStatus, outboxId } = input
  const nowIso = new Date().toISOString()
  const receiptReference = payload.receiptReference?.trim() || null

  return {
    id,
    driverId,
    tripId: null,
    isTripLinked: false,
    expenseDate: payload.expenseDate,
    category: payload.category,
    description: payload.description,
    amountReais: payload.amountReais,
    fuelLiters: payload.category === 'combustivel' ? (payload.fuelLiters ?? null) : null,
    pricePerLiterReais: resolvePricePerLiter(payload),
    paymentMethod: payload.paymentMethod,
    receiptReference,
    receiptBadgeType: receiptReference?.toUpperCase().includes('NF') ? 'fiscal' : 'simple',
    createdAt: nowIso,
    updatedAt: nowIso,
    ...(syncStatus ? { syncStatus } : {}),
    ...(outboxId ? { outboxId } : {}),
  }
}

function applyExpenseOutboxItem(mapped: ExpenseRecord[], item: OutboxItem, driverId: number): void {
  if (item.operation === 'delete' && item.serverId !== undefined) {
    const idx = mapped.findIndex((e) => e.id === item.serverId)
    if (idx !== -1) {
      mapped.splice(idx, 1)
    }
    return
  }
  if (!item.payload) {
    return
  }
  const payload = item.payload as ExpensePayloadInput
  if (item.operation === 'update' && item.serverId !== undefined) {
    const idx = mapped.findIndex((e) => e.id === item.serverId)
    if (idx !== -1) {
      mapped[idx] = buildOptimisticExpense({
        driverId,
        id: item.serverId,
        payload,
        syncStatus: item.status,
        outboxId: item.id,
      })
    }
    return
  }
  if (item.operation === 'create') {
    mapped.unshift(
      buildOptimisticExpense({
        driverId,
        id: item.localTempId ?? -1,
        payload,
        syncStatus: item.status,
        outboxId: item.id,
      }),
    )
  }
}

export function overlayExpensesWithOutbox(
  baseExpenses: readonly ExpenseDto[],
  outboxItems: readonly OutboxItem[],
  driverId: number,
): ExpenseRecord[] {
  const expenseItems = outboxItems.filter((item) => item.entityType === 'expense')
  if (expenseItems.length === 0) {
    return [...baseExpenses]
  }
  const mapped: ExpenseRecord[] = baseExpenses.map((expense) => ({ ...expense }))
  for (const item of expenseItems) {
    applyExpenseOutboxItem(mapped, item, driverId)
  }
  return mapped
}

export function buildExpenseSummaryFromRecords(
  records: readonly ExpenseRecord[],
): ExpenseListSummary {
  const countsByCategory = {
    ...EMPTY_EXPENSE_SUMMARY.countsByCategory,
    todas: records.length,
  }
  let totalAmountReais = 0
  for (const row of records) {
    countsByCategory[row.category] += 1
    totalAmountReais += row.amountReais
  }
  return {
    totalCount: records.length,
    totalAmountReais: Number(totalAmountReais.toFixed(2)),
    countsByCategory,
  }
}

function buildTargetIds(expenseId?: number): { localTempId?: number; serverId?: number } {
  if (expenseId === undefined) {
    return {}
  }
  return expenseId < 0 ? { localTempId: expenseId } : { serverId: expenseId }
}

async function enqueueOfflineExpenseMutation(
  driverId: number,
  operation: 'create' | 'update' | 'delete',
  options: { expenseId?: number; payload?: ExpensePayloadInput; expectedUpdatedAt?: string | null },
): Promise<ExpenseDto | undefined> {
  const item = await useOfflineOutbox().enqueue({
    driverId,
    entityType: 'expense',
    operation,
    ...buildTargetIds(options.expenseId),
    ...(options.payload ? { payload: options.payload as Record<string, unknown> } : {}),
    expectedUpdatedAt: options.expectedUpdatedAt ?? null,
  })
  if (operation === 'delete' || !options.payload) {
    return undefined
  }
  return buildOptimisticExpense({
    driverId,
    id: options.expenseId ?? item?.localTempId ?? -1,
    payload: options.payload,
    syncStatus: 'pendente',
    ...(item?.id ? { outboxId: item.id } : {}),
  })
}

async function performExpenseWrite<TResult>(
  canQueueOffline: boolean,
  driverId: number | undefined,
  onlineCall: () => Promise<TResult>,
  offlineFallback: () => Promise<TResult>,
): Promise<TResult> {
  if (import.meta.client && canQueueOffline && driverId) {
    return offlineFallback()
  }
  try {
    return await onlineCall()
  } catch (error: unknown) {
    if (import.meta.client && driverId && isOfflineNetworkFailure(error)) {
      return offlineFallback()
    }
    throw error
  }
}

export async function executeCreateExpense(
  payload: ExpensePayloadInput,
  ctx: { isOnline: boolean; driverId?: number },
): Promise<ExpenseDto> {
  return performExpenseWrite(
    !ctx.isOnline,
    ctx.driverId,
    async () => {
      const res = await $fetch<ApiItemResponse<ExpenseDto>>('/api/expenses', {
        method: 'POST',
        body: payload,
      })
      return res.data
    },
    () =>
      enqueueOfflineExpenseMutation(ctx.driverId ?? 0, 'create', {
        payload,
      }) as Promise<ExpenseDto>,
  )
}

export async function executeUpdateExpense(
  id: number,
  payload: ExpensePayloadInput,
  ctx: { isOnline: boolean; driverId?: number; expectedUpdatedAt?: string | null },
): Promise<ExpenseDto> {
  return performExpenseWrite(
    id < 0 || !ctx.isOnline,
    ctx.driverId,
    async () => {
      const res = await $fetch<ApiItemResponse<ExpenseDto>>(`/api/expenses/${id}`, {
        method: 'PUT',
        body: payload,
      })
      return res.data
    },
    () =>
      enqueueOfflineExpenseMutation(ctx.driverId ?? 0, 'update', {
        expenseId: id,
        payload,
        expectedUpdatedAt: ctx.expectedUpdatedAt ?? null,
      }) as Promise<ExpenseDto>,
  )
}

export async function executeDeleteExpense(
  id: number,
  ctx: { isOnline: boolean; driverId?: number; expectedUpdatedAt?: string },
): Promise<void> {
  return performExpenseWrite(
    id < 0 || !ctx.isOnline,
    ctx.driverId,
    async () => {
      await $fetch<ApiSuccessResponse>(`/api/expenses/${id}`, {
        method: 'DELETE',
        ...(ctx.expectedUpdatedAt ? { query: { expectedUpdatedAt: ctx.expectedUpdatedAt } } : {}),
      })
    },
    async () => {
      await enqueueOfflineExpenseMutation(ctx.driverId ?? 0, 'delete', {
        expenseId: id,
        expectedUpdatedAt: ctx.expectedUpdatedAt ?? null,
      })
    },
  )
}
