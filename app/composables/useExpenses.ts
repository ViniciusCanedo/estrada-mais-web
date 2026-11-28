import type { NuxtError } from '#app'
import {
  computed,
  getCurrentInstance,
  onMounted,
  onServerPrefetch,
  ref,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'
import type {
  ExpenseDto,
  ExpenseFilterCategory,
  ExpenseListResponse,
  ExpenseListSummary,
  ExpensePayloadInput,
} from '#shared/schemas/expense.schema'
import { EMPTY_EXPENSE_SUMMARY } from '../utils/expenses'
import {
  buildExpenseSummaryFromRecords,
  executeCreateExpense,
  executeDeleteExpense,
  executeUpdateExpense,
  overlayExpensesWithOutbox,
  type ExpenseRecord,
} from '../utils/expenses-offline'
import { useApiFetch } from './useApiFetch'
import { extractAuthErrorMessage, useAuthSession } from './useAuthSession'
import { useCompetencePeriod } from './useCompetencePeriod'
import {
  consumeDirtyCacheFlag,
  DASHBOARD_CACHE_KEY,
  DASHBOARD_DIRTY_STATE_KEY,
} from './useDashboard'
import { useGlobalModals } from './useGlobalModals'
import { useNetworkStatus } from './useNetworkStatus'
import { useOfflineOutbox } from './useOfflineOutbox'
import { useOfflineStorage } from './useOfflineStorage'
import { useTelemetrySync } from './useTelemetrySync'

export const EXPENSES_CACHE_KEY = 'expenses-ledger'
export const EXPENSES_DIRTY_STATE_KEY = 'estrada-expenses-dirty'

export interface UseExpensesOptions {
  autoFetch?: boolean
}

export interface ExpensesState {
  expenses: ComputedRef<ExpenseRecord[]>
  summary: ComputedRef<ExpenseListSummary>
  activeCategory: Ref<ExpenseFilterCategory>
  editingExpense: Ref<ExpenseDto | null>
  pending: ComputedRef<boolean>
  mutating: Ref<boolean>
  deletingId: Ref<number | null>
  mutationError: Ref<string | null>
  error: Ref<NuxtError<unknown> | undefined>
  setCategory: (category: ExpenseFilterCategory) => void
  refresh: () => Promise<void>
  openCreateExpenseModal: () => void
  openEditExpenseModal: (expense: ExpenseDto) => void
  clearEditingExpense: () => void
  createExpense: (payload: ExpensePayloadInput) => Promise<ExpenseDto>
  updateExpense: (id: number, payload: ExpensePayloadInput) => Promise<ExpenseDto>
  deleteExpense: (id: number, expectedUpdatedAt?: string) => Promise<void>
}

interface ExpensesSharedRefs {
  activeCategory: Ref<ExpenseFilterCategory>
  editingExpense: Ref<ExpenseDto | null>
  mutating: Ref<boolean>
  deletingId: Ref<number | null>
  mutationError: Ref<string | null>
}

function useExpensesSharedRefs(): ExpensesSharedRefs {
  return {
    activeCategory: useState<ExpenseFilterCategory>('estrada-expenses-category', () => 'todas'),
    editingExpense: useState<ExpenseDto | null>('estrada-expenses-editing', () => null),
    mutating: useState<boolean>('estrada-expenses-mutating', () => false),
    deletingId: useState<number | null>('estrada-expenses-deleting-id', () => null),
    mutationError: useState<string | null>('estrada-expenses-mutation-error', () => null),
  }
}

async function refreshLedgerAndSidebar(refreshSync: () => Promise<void>): Promise<void> {
  if (typeof useState === 'function') {
    useState<boolean>(DASHBOARD_DIRTY_STATE_KEY, () => false).value = true
  }
  const tasks: Promise<unknown>[] = [refreshSync()]
  if (typeof refreshNuxtData === 'function') {
    tasks.push(refreshNuxtData(EXPENSES_CACHE_KEY), refreshNuxtData(DASHBOARD_CACHE_KEY))
  }
  await Promise.all(tasks)
}

async function runExpenseMutation<T>(options: {
  mutationError: Ref<string | null>
  refreshSync: () => Promise<void>
  fallbackMessage: string
  operation: () => Promise<T>
  onPendingChange: (isPending: boolean) => void
}): Promise<T> {
  options.onPendingChange(true)
  options.mutationError.value = null
  try {
    const result = await options.operation()
    await refreshLedgerAndSidebar(options.refreshSync)
    return result
  } catch (caught: unknown) {
    options.mutationError.value = extractAuthErrorMessage(caught, options.fallbackMessage)
    throw caught
  } finally {
    options.onPendingChange(false)
  }
}

function createExpenseActions(
  refs: ExpensesSharedRefs,
  refreshSync: () => Promise<void>,
): Pick<ExpensesState, 'createExpense' | 'updateExpense' | 'deleteExpense'> {
  const auth = useAuthSession()
  const network = useNetworkStatus()
  const ctx = () => ({
    isOnline: network.isOnline.value,
    ...(auth.user.value?.id !== undefined ? { driverId: auth.user.value.id } : {}),
  })
  const save = <T>(op: () => Promise<T>) =>
    runExpenseMutation({
      mutationError: refs.mutationError,
      refreshSync,
      fallbackMessage: 'Não foi possível salvar a despesa.',
      onPendingChange: (p) => {
        refs.mutating.value = p
      },
      operation: op,
    })

  return {
    createExpense: (payload) => save(() => executeCreateExpense(payload, ctx())),
    updateExpense: (id, payload) =>
      save(() =>
        executeUpdateExpense(id, payload, {
          ...ctx(),
          expectedUpdatedAt: refs.editingExpense.value?.updatedAt ?? null,
        }),
      ),
    deleteExpense: (id, expectedUpdatedAt) =>
      runExpenseMutation({
        mutationError: refs.mutationError,
        refreshSync,
        fallbackMessage: 'Não foi possível excluir a despesa.',
        onPendingChange: (p) => {
          refs.deletingId.value = p ? id : null
        },
        operation: () =>
          executeDeleteExpense(id, {
            ...ctx(),
            ...(expectedUpdatedAt !== undefined ? { expectedUpdatedAt } : {}),
          }),
      }),
  }
}

function attachExpensesLifecycle(
  asyncData: ReturnType<typeof useApiFetch<ExpenseListResponse>>,
  cachedFallback: Ref<ExpenseListResponse | null>,
  expensesDirty: Ref<boolean>,
  scopeRef: ComputedRef<string>,
): void {
  const auth = useAuthSession()
  const storage = useOfflineStorage()
  const outbox = useOfflineOutbox()

  if (import.meta.client) {
    watch(
      () => asyncData.data.value,
      (payload) => {
        expensesDirty.value = false
        const driverId = auth.user.value?.id
        if (payload && driverId) {
          void storage.setReadCache(driverId, 'expenses', scopeRef.value, payload)
        }
      },
      { immediate: true },
    )
  }
  if (!getCurrentInstance()) {
    return
  }
  onServerPrefetch(async () => {
    await asyncData
  })
  onMounted(async () => {
    const driverId = auth.user.value?.id
    if (!driverId) {
      return
    }
    const cached = await storage.getReadCache<ExpenseListResponse>(
      driverId,
      'expenses',
      scopeRef.value,
    )
    if (cached) {
      cachedFallback.value = cached.payload
    }
    await outbox.loadForDriver(driverId)
  })
}

function buildNoopExpensesFetch() {
  return {
    expenses: computed(() => [] as ExpenseRecord[]),
    summary: computed(() => EMPTY_EXPENSE_SUMMARY),
    pending: computed(() => false),
    error: ref<NuxtError<unknown> | undefined>(undefined),
    refresh: async (): Promise<void> => {
      if (typeof refreshNuxtData === 'function') {
        await refreshNuxtData(EXPENSES_CACHE_KEY)
      }
    },
  }
}

function useExpensesFetch(
  autoFetch: boolean,
  selectedMonth: Ref<string>,
  activeCategory: Ref<ExpenseFilterCategory>,
) {
  if (!autoFetch) {
    return buildNoopExpensesFetch()
  }

  const auth = useAuthSession()
  const outbox = useOfflineOutbox()
  const cachedFallback = ref<ExpenseListResponse | null>(null)
  const scopeRef = computed(() => `${selectedMonth.value}:${activeCategory.value}`)
  const expensesDirty = consumeDirtyCacheFlag(EXPENSES_DIRTY_STATE_KEY, EXPENSES_CACHE_KEY)
  const asyncData = useApiFetch<ExpenseListResponse>('/expenses', {
    key: EXPENSES_CACHE_KEY,
    query: computed(() => ({ month: selectedMonth.value, category: activeCategory.value })),
  })

  attachExpensesLifecycle(asyncData, cachedFallback, expensesDirty, scopeRef)

  const effective = computed(() => asyncData.data.value ?? cachedFallback.value ?? null)
  const overlaid = computed(() =>
    overlayExpensesWithOutbox(
      effective.value?.data ?? [],
      outbox.items.value,
      auth.user.value?.id ?? 0,
    ),
  )

  return {
    expenses: overlaid,
    summary: computed(() =>
      overlaid.value.length > 0 && outbox.items.value.some((i) => i.entityType === 'expense')
        ? buildExpenseSummaryFromRecords(overlaid.value)
        : (effective.value?.meta ?? EMPTY_EXPENSE_SUMMARY),
    ),
    pending: computed(() => asyncData.status.value === 'pending' && !cachedFallback.value),
    error: computed(() => (cachedFallback.value ? undefined : asyncData.error.value)) as Ref<
      NuxtError<unknown> | undefined
    >,
    refresh: async (): Promise<void> => {
      await asyncData.refresh()
    },
  }
}

/**
 * Gerencia o Ledger de Despesas sincronizado com competência mensal, modais globais e Sidebar.
 */
export function useExpenses(options: UseExpensesOptions = {}): ExpensesState {
  const { selectedMonth } = useCompetencePeriod()
  const { openExpenseModal } = useGlobalModals()
  const { refreshSync } = useTelemetrySync()
  const refs = useExpensesSharedRefs()
  const fetchState = useExpensesFetch(options.autoFetch ?? true, selectedMonth, refs.activeCategory)
  const actions = createExpenseActions(refs, refreshSync)

  return {
    ...fetchState,
    ...actions,
    activeCategory: refs.activeCategory,
    editingExpense: refs.editingExpense,
    mutating: refs.mutating,
    deletingId: refs.deletingId,
    mutationError: refs.mutationError,
    setCategory: (category) => {
      refs.activeCategory.value = category
    },
    openCreateExpenseModal: () => {
      refs.editingExpense.value = null
      refs.mutationError.value = null
      openExpenseModal()
    },
    openEditExpenseModal: (expense) => {
      refs.editingExpense.value = expense
      refs.mutationError.value = null
      openExpenseModal()
    },
    clearEditingExpense: () => {
      refs.editingExpense.value = null
      refs.mutationError.value = null
    },
  }
}
