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
  TripDto,
  TripListResponse,
  TripListSummaryDto,
  TripPayloadInput,
  TripPeriodOption,
  TripSortDirection,
  TripSortField,
} from '#shared/schemas/trip.schema'
import {
  buildTripListSummaryFromRecords,
  executeCreateTrip,
  executeDeleteTrip,
  executeUpdateTrip,
  overlayTripsWithOutbox,
  type TripRecord,
} from '../utils/trips-offline'
import { useApiFetch } from './useApiFetch'
import { useAuthSession } from './useAuthSession'
import { useCompetencePeriod } from './useCompetencePeriod'
import { DASHBOARD_CACHE_KEY, DASHBOARD_DIRTY_STATE_KEY } from './useDashboard'
import { EXPENSES_CACHE_KEY, EXPENSES_DIRTY_STATE_KEY } from './useExpenses'
import { useGlobalModals } from './useGlobalModals'
import { useNetworkStatus } from './useNetworkStatus'
import { useOfflineOutbox } from './useOfflineOutbox'
import { useOfflineStorage } from './useOfflineStorage'
import { useTelemetrySync } from './useTelemetrySync'

export const TRIPS_LIST_CACHE_KEY = 'trips-list'

const EMPTY_SUMMARY: TripListSummaryDto = {
  totalDistanceKm: 0,
  weightedAverageKmL: 0,
  totalFuelCostReais: 0,
  totalTollCostReais: 0,
  totalFreightValueReais: 0,
  weightedCostPerKmReais: 0,
}

export interface TripModalController {
  isTripModalOpen: Ref<boolean>
  editingTrip: Ref<TripDto | null>
  openCreateTripModal: () => void
  openEditTripModal: (trip: TripDto) => void
  closeTripModal: () => void
  createTrip: (payload: TripPayloadInput) => Promise<TripDto>
  updateTrip: (tripId: number, payload: TripPayloadInput) => Promise<TripDto>
  deleteTrip: (tripId: number, expectedUpdatedAt?: string) => Promise<void>
}

export interface TripsPageState extends TripModalController {
  trips: ComputedRef<TripRecord[]>
  totalCount: ComputedRef<number>
  availableStates: ComputedRef<string[]>
  summary: ComputedRef<TripListSummaryDto>
  pending: ComputedRef<boolean>
  error: Ref<NuxtError<unknown> | undefined>
  period: Ref<TripPeriodOption>
  search: Ref<string>
  selectedState: Ref<string>
  sortBy: Ref<TripSortField>
  sortDir: Ref<TripSortDirection>
  refresh: () => Promise<void>
  toggleSort: (column: TripSortField) => void
  resetFilters: () => void
}

async function refreshTripsAndTelemetry(refreshSync: () => Promise<void>): Promise<void> {
  if (typeof useState === 'function') {
    useState<boolean>(DASHBOARD_DIRTY_STATE_KEY, () => false).value = true
    useState<boolean>(EXPENSES_DIRTY_STATE_KEY, () => false).value = true
  }
  const tasks: Promise<unknown>[] = [refreshSync()]
  if (typeof refreshNuxtData === 'function') {
    tasks.push(
      refreshNuxtData(TRIPS_LIST_CACHE_KEY),
      refreshNuxtData(EXPENSES_CACHE_KEY),
      refreshNuxtData(DASHBOARD_CACHE_KEY),
    )
  }
  await Promise.all(tasks)
}

/**
 * Controla o estado compartilhado de abertura, edição e mutações do modal global de Viagens.
 */
export function useTripModalState(): TripModalController {
  const { isTripModalOpen, openTripModal, closeModals } = useGlobalModals()
  const { refreshSync } = useTelemetrySync()
  const auth = useAuthSession()
  const network = useNetworkStatus()
  const editingTrip = useState<TripDto | null>('estrada-editing-trip', () => null)
  const refresh = (): Promise<void> => refreshTripsAndTelemetry(refreshSync)

  return {
    isTripModalOpen,
    editingTrip,
    openCreateTripModal: () => {
      editingTrip.value = null
      openTripModal()
    },
    openEditTripModal: (trip: TripDto) => {
      editingTrip.value = trip
      openTripModal()
    },
    closeTripModal: () => {
      editingTrip.value = null
      closeModals()
    },
    createTrip: (payload) =>
      executeCreateTrip(payload, {
        isOnline: network.isOnline.value,
        ...(auth.user.value?.id !== undefined ? { driverId: auth.user.value.id } : {}),
        refresh,
      }),
    updateTrip: (tripId, payload) =>
      executeUpdateTrip(tripId, payload, {
        isOnline: network.isOnline.value,
        ...(auth.user.value?.id !== undefined ? { driverId: auth.user.value.id } : {}),
        expectedUpdatedAt: editingTrip.value?.updatedAt ?? null,
        refresh,
      }),
    deleteTrip: (tripId, expectedUpdatedAt) =>
      executeDeleteTrip(tripId, {
        isOnline: network.isOnline.value,
        ...(auth.user.value?.id !== undefined ? { driverId: auth.user.value.id } : {}),
        ...(expectedUpdatedAt !== undefined ? { expectedUpdatedAt } : {}),
        refresh,
      }),
  }
}

function useTripsFilterRefs() {
  return {
    period: useState<TripPeriodOption>('estrada-trips-period', () => 'month'),
    search: useState<string>('estrada-trips-search', () => ''),
    selectedState: useState<string>('estrada-trips-state', () => 'TODOS'),
    sortBy: useState<TripSortField>('estrada-trips-sort-by', () => 'tripDate'),
    sortDir: useState<TripSortDirection>('estrada-trips-sort-dir', () => 'desc'),
  }
}

function buildTripsQueryParams(month: string, filters: ReturnType<typeof useTripsFilterRefs>) {
  const trimmedSearch = filters.search.value.trim()
  return {
    month,
    period: filters.period.value,
    ...(trimmedSearch.length > 0 ? { search: trimmedSearch } : {}),
    state: filters.selectedState.value,
    sortBy: filters.sortBy.value,
    sortDir: filters.sortDir.value,
  }
}

export function resetTripsFilterState(): void {
  const filters = useTripsFilterRefs()
  filters.period.value = 'month'
  filters.search.value = ''
  filters.selectedState.value = 'TODOS'
  filters.sortBy.value = 'tripDate'
  filters.sortDir.value = 'desc'
}

function attachTripsLifecycle(
  tripsAsyncData: ReturnType<typeof useApiFetch<TripListResponse>>,
  cachedFallback: Ref<TripListResponse | null>,
  scopeRef: ComputedRef<string>,
): void {
  const auth = useAuthSession()
  const storage = useOfflineStorage()
  const outbox = useOfflineOutbox()

  if (import.meta.client) {
    watch(
      () => tripsAsyncData.data.value,
      (payload) => {
        const driverId = auth.user.value?.id
        if (payload && driverId) {
          void storage.setReadCache(driverId, 'trips', scopeRef.value, payload)
        }
      },
      { immediate: true },
    )
  }
  if (!getCurrentInstance()) {
    return
  }
  onServerPrefetch(async () => {
    await tripsAsyncData
  })
  onMounted(async () => {
    const driverId = auth.user.value?.id
    if (!driverId) {
      return
    }
    const cached = await storage.getReadCache<TripListResponse>(driverId, 'trips', scopeRef.value)
    if (cached) {
      cachedFallback.value = cached.payload
    }
    await outbox.loadForDriver(driverId)
  })
}

/**
 * Gerencia listagem SSR reativa, cache offline, filtros, ordenação e mutações da página de Viagens.
 */
export function useTrips(): TripsPageState {
  const { selectedMonth } = useCompetencePeriod()
  const auth = useAuthSession()
  const outbox = useOfflineOutbox()
  const filters = useTripsFilterRefs()
  const cachedFallback = ref<TripListResponse | null>(null)
  const scopeRef = computed(() => `${selectedMonth.value}:${filters.period.value}`)
  const tripsAsyncData = useApiFetch<TripListResponse>('/trips', {
    key: TRIPS_LIST_CACHE_KEY,
    query: computed(() => buildTripsQueryParams(selectedMonth.value, filters)),
  })

  attachTripsLifecycle(tripsAsyncData, cachedFallback, scopeRef)

  const effectiveResponse = computed(
    () => tripsAsyncData.data.value ?? cachedFallback.value ?? null,
  )
  const overlaidTrips = computed(() =>
    overlayTripsWithOutbox(
      effectiveResponse.value?.data ?? [],
      outbox.items.value,
      auth.user.value?.id ?? 0,
    ),
  )

  return {
    ...useTripModalState(),
    trips: overlaidTrips,
    totalCount: computed(() => overlaidTrips.value.length),
    availableStates: computed(() => effectiveResponse.value?.meta.availableStates ?? []),
    summary: computed(() =>
      overlaidTrips.value.length > 0
        ? buildTripListSummaryFromRecords(overlaidTrips.value)
        : (effectiveResponse.value?.meta.summary ?? EMPTY_SUMMARY),
    ),
    pending: computed(() => tripsAsyncData.status.value === 'pending' && !cachedFallback.value),
    error: computed(() => (cachedFallback.value ? undefined : tripsAsyncData.error.value)) as Ref<
      NuxtError<unknown> | undefined
    >,
    ...filters,
    refresh: () => tripsAsyncData.refresh(),
    toggleSort: (column: TripSortField) => {
      if (filters.sortBy.value === column) {
        filters.sortDir.value = filters.sortDir.value === 'asc' ? 'desc' : 'asc'
        return
      }
      filters.sortBy.value = column
      filters.sortDir.value = column === 'route' ? 'asc' : 'desc'
    },
    resetFilters: resetTripsFilterState,
  }
}
