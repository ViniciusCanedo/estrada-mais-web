import type { OutboxItem, OutboxStatus } from '#shared/schemas/sync.schema'
import type { TripDto, TripListSummaryDto, TripPayloadInput } from '#shared/schemas/trip.schema'
import type { ApiItemResponse, ApiSuccessResponse } from '#shared/types/domain'
import {
  calculateTripListSummary,
  calculateTripTelematics,
  tryParseCityAndState,
} from '#shared/utils/telematics'
import { useOfflineOutbox } from '../composables/useOfflineOutbox'

export type TripRecord = TripDto & {
  syncStatus?: OutboxStatus
  outboxId?: string
}

interface OptimisticTripInput {
  driverId: number
  id: number
  payload: TripPayloadInput
  syncStatus?: OutboxStatus
  outboxId?: string
}

function isOfflineNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true
  }
  if (!error || typeof error !== 'object') {
    return false
  }
  const candidate = error as { statusCode?: number; status?: number }
  return candidate.statusCode === undefined && candidate.status === undefined
}

function resolveCityState(raw: string): { city: string; state: string } {
  const parsed = tryParseCityAndState(raw)
  return { city: parsed?.city ?? raw, state: parsed?.state ?? '' }
}

function buildOptimisticTrip(input: OptimisticTripInput): TripRecord {
  const { driverId, id, payload, syncStatus, outboxId } = input
  const originLoc = resolveCityState(payload.origin)
  const destLoc = resolveCityState(payload.destination)
  const telematics = calculateTripTelematics({
    kmStart: payload.kmStart,
    kmEnd: payload.kmEnd,
    fuelLiters: payload.fuelLiters,
    fuelCostReais: payload.fuelCostReais,
    tollCostReais: payload.tollCostReais,
  })
  const nowIso = new Date().toISOString()

  return {
    id,
    driverId,
    tripDate: payload.tripDate,
    invoiceNumber: payload.invoiceNumber ?? null,
    origin: payload.origin,
    originCity: originLoc.city,
    originState: originLoc.state,
    destination: payload.destination,
    destinationCity: destLoc.city,
    destinationState: destLoc.state,
    cargoWeightTons: payload.cargoWeightTons ?? null,
    freightValueReais: payload.freightValueReais,
    tollCostReais: payload.tollCostReais,
    kmStart: payload.kmStart,
    kmEnd: payload.kmEnd,
    distanceKm: telematics.distanceKm,
    fuelLiters: payload.fuelLiters,
    fuelCostReais: payload.fuelCostReais,
    kmPerLiter: telematics.kmPerLiter,
    costPerKmReais: telematics.costPerKmReais,
    createdAt: nowIso,
    updatedAt: nowIso,
    ...(syncStatus ? { syncStatus } : {}),
    ...(outboxId ? { outboxId } : {}),
  }
}

function applyTripOutboxItem(mapped: TripRecord[], item: OutboxItem, driverId: number): void {
  if (item.operation === 'delete' && item.serverId !== undefined) {
    const idx = mapped.findIndex((t) => t.id === item.serverId)
    if (idx !== -1) {
      mapped.splice(idx, 1)
    }
    return
  }
  if (!item.payload) {
    return
  }
  const payload = item.payload as TripPayloadInput
  if (item.operation === 'update' && item.serverId !== undefined) {
    const idx = mapped.findIndex((t) => t.id === item.serverId)
    if (idx !== -1) {
      mapped[idx] = buildOptimisticTrip({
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
      buildOptimisticTrip({
        driverId,
        id: item.localTempId ?? -1,
        payload,
        syncStatus: item.status,
        outboxId: item.id,
      }),
    )
  }
}

export function overlayTripsWithOutbox(
  baseTrips: readonly TripDto[],
  outboxItems: readonly OutboxItem[],
  driverId: number,
): TripRecord[] {
  const tripItems = outboxItems.filter((item) => item.entityType === 'trip')
  if (tripItems.length === 0) {
    return [...baseTrips]
  }
  const mapped: TripRecord[] = baseTrips.map((trip) => ({ ...trip }))
  for (const item of tripItems) {
    applyTripOutboxItem(mapped, item, driverId)
  }
  return mapped
}

export function buildTripListSummaryFromRecords(trips: readonly TripRecord[]): TripListSummaryDto {
  return calculateTripListSummary(trips)
}

function buildTargetIds(tripId?: number): { localTempId?: number; serverId?: number } {
  if (tripId === undefined) {
    return {}
  }
  return tripId < 0 ? { localTempId: tripId } : { serverId: tripId }
}

async function enqueueOfflineTripMutation(
  driverId: number,
  operation: 'create' | 'update' | 'delete',
  options: { tripId?: number; payload?: TripPayloadInput; expectedUpdatedAt?: string | null },
): Promise<TripDto | undefined> {
  const item = await useOfflineOutbox().enqueue({
    driverId,
    entityType: 'trip',
    operation,
    ...buildTargetIds(options.tripId),
    ...(options.payload ? { payload: options.payload as Record<string, unknown> } : {}),
    expectedUpdatedAt: options.expectedUpdatedAt ?? null,
  })
  if (operation === 'delete' || !options.payload) {
    return undefined
  }
  return buildOptimisticTrip({
    driverId,
    id: options.tripId ?? item?.localTempId ?? -1,
    payload: options.payload,
    syncStatus: 'pendente',
    ...(item?.id ? { outboxId: item.id } : {}),
  })
}

async function performTripWrite<TResult>(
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
    if (import.meta.client && driverId && isOfflineNetworkError(error)) {
      return offlineFallback()
    }
    throw error
  }
}

export async function executeCreateTrip(
  payload: TripPayloadInput,
  ctx: { isOnline: boolean; driverId?: number; refresh: () => Promise<void> },
): Promise<TripDto> {
  return performTripWrite(
    !ctx.isOnline,
    ctx.driverId,
    async () => {
      const res = await $fetch<ApiItemResponse<TripDto>>('/api/trips', {
        method: 'POST',
        body: payload,
      })
      await ctx.refresh()
      return res.data
    },
    () => enqueueOfflineTripMutation(ctx.driverId ?? 0, 'create', { payload }) as Promise<TripDto>,
  )
}

export async function executeUpdateTrip(
  tripId: number,
  payload: TripPayloadInput,
  ctx: {
    isOnline: boolean
    driverId?: number
    expectedUpdatedAt?: string | null
    refresh: () => Promise<void>
  },
): Promise<TripDto> {
  return performTripWrite(
    tripId < 0 || !ctx.isOnline,
    ctx.driverId,
    async () => {
      const res = await $fetch<ApiItemResponse<TripDto>>(`/api/trips/${tripId}`, {
        method: 'PUT',
        body: payload,
      })
      await ctx.refresh()
      return res.data
    },
    () =>
      enqueueOfflineTripMutation(ctx.driverId ?? 0, 'update', {
        tripId,
        payload,
        expectedUpdatedAt: ctx.expectedUpdatedAt ?? null,
      }) as Promise<TripDto>,
  )
}

export async function executeDeleteTrip(
  tripId: number,
  ctx: {
    isOnline: boolean
    driverId?: number
    expectedUpdatedAt?: string
    refresh: () => Promise<void>
  },
): Promise<void> {
  return performTripWrite(
    tripId < 0 || !ctx.isOnline,
    ctx.driverId,
    async () => {
      await $fetch<ApiSuccessResponse>(`/api/trips/${tripId}`, {
        method: 'DELETE',
        ...(ctx.expectedUpdatedAt ? { query: { expectedUpdatedAt: ctx.expectedUpdatedAt } } : {}),
      })
      await ctx.refresh()
    },
    async () => {
      await enqueueOfflineTripMutation(ctx.driverId ?? 0, 'delete', {
        tripId,
        expectedUpdatedAt: ctx.expectedUpdatedAt ?? null,
      })
    },
  )
}
