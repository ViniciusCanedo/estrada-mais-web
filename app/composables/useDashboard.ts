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
import type { SessionUser } from '#shared/schemas/auth.schema'
import type { ExpenseDto, ExpenseListResponse } from '#shared/schemas/expense.schema'
import type { DashboardApiResponse, DashboardFullPayload } from '#shared/schemas/report.schema'
import type { TripDto, TripListResponse } from '#shared/schemas/trip.schema'
import { useApiFetch } from './useApiFetch'
import { useCompetencePeriod } from './useCompetencePeriod'
import { useOfflineStorage } from './useOfflineStorage'

export const DASHBOARD_CACHE_KEY = 'dashboard-summary'
export const DASHBOARD_DIRTY_STATE_KEY = 'estrada-dashboard-dirty'

export interface DashboardState {
  dashboard: ComputedRef<DashboardFullPayload | null>
  pending: ComputedRef<boolean>
  error: Ref<NuxtError<unknown> | undefined>
  refresh: () => Promise<void>
}

export interface PrintReportState {
  dashboard: ComputedRef<DashboardFullPayload | null>
  trips: ComputedRef<TripDto[]>
  expenses: ComputedRef<ExpenseDto[]>
  pending: ComputedRef<boolean>
  error: ComputedRef<NuxtError<unknown> | undefined>
  refresh: () => Promise<void>
}

/**
 * Marca o Painel Principal como desatualizado e dispara refresh imediato se estiver ativo.
 */
export async function invalidateDashboardCache(clearImmediately = false): Promise<void> {
  if (typeof useState === 'function') {
    useState<boolean>(DASHBOARD_DIRTY_STATE_KEY, () => false).value = !clearImmediately
  }
  if (clearImmediately && typeof clearNuxtData === 'function') {
    clearNuxtData(DASHBOARD_CACHE_KEY)
  }
  if (typeof refreshNuxtData === 'function') {
    await refreshNuxtData(DASHBOARD_CACHE_KEY)
  }
}

/**
 * Consome o sinalizador de cache sujo no cliente e limpa a entrada Nuxt antes de nova leitura.
 */
export function consumeDirtyCacheFlag(flagKey: string, cacheKey: string): Ref<boolean> {
  const dirtyFlag =
    typeof useState === 'function' ? useState<boolean>(flagKey, () => false) : ref(false)
  if (import.meta.client && dirtyFlag.value && typeof clearNuxtData === 'function') {
    dirtyFlag.value = false
    clearNuxtData(cacheKey)
  }
  return dirtyFlag
}

function attachDashboardCacheLifecycle(
  asyncData: ReturnType<typeof useApiFetch<DashboardApiResponse>>,
  cachedFallback: Ref<DashboardFullPayload | null>,
  dashboardDirty: Ref<boolean>,
  selectedMonth: Ref<string>,
): void {
  const userState =
    typeof useState === 'function'
      ? useState<SessionUser | null>('auth:user', () => null)
      : ref(null)
  const storage = useOfflineStorage()

  if (import.meta.client) {
    watch(
      () => asyncData.data.value?.data,
      (payload) => {
        dashboardDirty.value = false
        const driverId = userState.value?.id
        if (payload && driverId) {
          void storage.setReadCache(driverId, 'dashboard', selectedMonth.value, payload)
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
    const driverId = userState.value?.id
    if (!driverId) {
      return
    }
    const cached = await storage.getReadCache<DashboardFullPayload>(
      driverId,
      'dashboard',
      selectedMonth.value,
    )
    if (cached) {
      cachedFallback.value = cached.payload
    }
  })
}

/**
 * Busca os dados consolidados do Painel Principal de forma reativa ao mês da Top Bar.
 */
export function useDashboard(): DashboardState {
  const { selectedMonth } = useCompetencePeriod()
  const cachedFallback = ref<DashboardFullPayload | null>(null)
  const dashboardDirty = consumeDirtyCacheFlag(DASHBOARD_DIRTY_STATE_KEY, DASHBOARD_CACHE_KEY)

  const asyncData = useApiFetch<DashboardApiResponse>('/reports/dashboard', {
    key: DASHBOARD_CACHE_KEY,
    query: computed(() => ({ month: selectedMonth.value })),
  })

  attachDashboardCacheLifecycle(asyncData, cachedFallback, dashboardDirty, selectedMonth)

  return {
    dashboard: computed(() => asyncData.data.value?.data ?? cachedFallback.value ?? null),
    pending: computed(() => asyncData.status.value === 'pending' && !cachedFallback.value),
    error: computed(() => (cachedFallback.value ? undefined : asyncData.error.value)) as Ref<
      NuxtError<unknown> | undefined
    >,
    refresh: async (): Promise<void> => {
      dashboardDirty.value = false
      await asyncData.refresh()
    },
  }
}

function attachPrintCacheLifecycle(
  reportMonth: Ref<string>,
  fallbacks: {
    dashboard: Ref<DashboardFullPayload | null>
    trips: Ref<TripDto[] | null>
    expenses: Ref<ExpenseDto[] | null>
  },
  requests: Promise<unknown>[],
): void {
  if (!getCurrentInstance()) {
    return
  }
  onServerPrefetch(async () => {
    await Promise.all(requests)
  })
  onMounted(async () => {
    const userState =
      typeof useState === 'function'
        ? useState<SessionUser | null>('auth:user', () => null)
        : ref(null)
    const driverId = userState.value?.id
    if (!driverId) {
      return
    }
    const storage = useOfflineStorage()
    const [cachedDash, cachedTrips, cachedExp] = await Promise.all([
      storage.getReadCache<DashboardFullPayload>(driverId, 'dashboard', reportMonth.value),
      storage.getReadCache<TripListResponse>(driverId, 'trips', `${reportMonth.value}:month`),
      storage.getReadCache<ExpenseListResponse>(driverId, 'expenses', `${reportMonth.value}:todas`),
    ])
    if (cachedDash) {
      fallbacks.dashboard.value = cachedDash.payload
    }
    if (cachedTrips) {
      fallbacks.trips.value = cachedTrips.payload.data
    }
    if (cachedExp) {
      fallbacks.expenses.value = cachedExp.payload.data
    }
  })
}

/**
 * Carrega resumo contábil e listas completas de viagens e despesas para a página de impressão A4.
 */
export function usePrintReport(reportMonth: Ref<string>): PrintReportState {
  const cachedDashboard = ref<DashboardFullPayload | null>(null)
  const cachedTrips = ref<TripDto[] | null>(null)
  const cachedExpenses = ref<ExpenseDto[] | null>(null)

  const summaryData = useApiFetch<DashboardApiResponse>('/reports/dashboard', {
    key: 'print-report-summary',
    query: computed(() => ({ month: reportMonth.value })),
  })
  const tripsData = useApiFetch<TripListResponse>('/trips', {
    key: 'print-report-trips',
    query: computed(() => ({ month: reportMonth.value, period: 'month' })),
  })
  const expensesData = useApiFetch<ExpenseListResponse>('/expenses', {
    key: 'print-report-expenses',
    query: computed(() => ({ month: reportMonth.value, category: 'todas' })),
  })

  attachPrintCacheLifecycle(
    reportMonth,
    { dashboard: cachedDashboard, trips: cachedTrips, expenses: cachedExpenses },
    [summaryData, tripsData, expensesData],
  )

  return {
    dashboard: computed(() => summaryData.data.value?.data ?? cachedDashboard.value ?? null),
    trips: computed(() => tripsData.data.value?.data ?? cachedTrips.value ?? []),
    expenses: computed(() => expensesData.data.value?.data ?? cachedExpenses.value ?? []),
    pending: computed(
      () =>
        !cachedDashboard.value &&
        (summaryData.status.value === 'pending' ||
          tripsData.status.value === 'pending' ||
          expensesData.status.value === 'pending'),
    ),
    error: computed(() =>
      cachedDashboard.value
        ? undefined
        : (summaryData.error.value ?? tripsData.error.value ?? expensesData.error.value),
    ),
    refresh: async (): Promise<void> => {
      await Promise.all([summaryData.refresh(), tripsData.refresh(), expensesData.refresh()])
    },
  }
}
