<script setup lang="ts">
import type { TripDto } from '#shared/schemas/trip.schema'
import { toCents, toMilliKmL } from '#shared/utils/units'
import type { TripRecord } from '~/utils/trips-offline'
import {
  formatCargoTons,
  formatCurrencyFromCents,
  formatDateBr,
  formatKm,
  formatKmPerLiterFromMilli,
} from '~/utils/formatters'
import ItemSyncBadge from '../ui/ItemSyncBadge.vue'

defineProps<{
  trip: TripRecord
}>()

const emit = defineEmits<{
  edit: [trip: TripDto]
  delete: [trip: TripDto]
}>()

function formatKmPerLiterValue(kmPerLiter: number): string {
  return formatKmPerLiterFromMilli(toMilliKmL(kmPerLiter)).replace(' km/L', '')
}
</script>

<template>
  <article
    data-testid="trip-mobile-card"
    class="space-y-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-4"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0 space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-mono text-xs text-highway-muted">{{
            formatDateBr(trip.tripDate)
          }}</span>
          <span v-if="trip.invoiceNumber" class="font-mono text-xs text-highway-muted">
            • NF #{{ trip.invoiceNumber }}
          </span>
          <ItemSyncBadge v-if="trip.syncStatus" :status="trip.syncStatus" />
        </div>
        <h3 class="font-sans text-sm font-semibold wrap-break-word text-white">
          {{ trip.origin }} → {{ trip.destination }}
        </h3>
      </div>

      <div class="flex shrink-0 items-center gap-1">
        <button
          type="button"
          title="Editar"
          :aria-label="`Editar viagem ${trip.origin} para ${trip.destination}`"
          class="flex min-h-11 min-w-11 items-center justify-center rounded-sm text-highway-muted transition-colors hover:bg-asphalt-elevated hover:text-amber-default"
          @click="emit('edit', trip)"
        >
          <UIcon name="i-lucide-pencil" class="size-4" />
        </button>
        <button
          type="button"
          title="Excluir"
          :aria-label="`Excluir viagem ${trip.origin} para ${trip.destination}`"
          class="flex min-h-11 min-w-11 items-center justify-center rounded-sm text-highway-muted transition-colors hover:bg-asphalt-elevated hover:text-highway-red"
          @click="emit('delete', trip)"
        >
          <UIcon name="i-lucide-trash-2" class="size-4" />
        </button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-2 border-t border-asphalt-border/60 pt-3 font-mono text-xs">
      <div>
        <span class="block text-[10px] text-highway-muted uppercase">Distância / Carga</span>
        <span class="font-bold text-white">{{ formatKm(trip.distanceKm) }}</span>
        <span v-if="trip.cargoWeightTons !== null" class="text-highway-muted">
          • {{ formatCargoTons(trip.cargoWeightTons) }}
        </span>
      </div>
      <div class="text-right">
        <span class="block text-[10px] text-highway-muted uppercase">Média / Custo KM</span>
        <span class="font-semibold text-amber-default">
          {{ formatKmPerLiterValue(trip.kmPerLiter) }} km/L
        </span>
        <span class="text-highway-muted">
          • {{ formatCurrencyFromCents(toCents(trip.costPerKmReais)) }}
        </span>
      </div>
      <div>
        <span class="block text-[10px] text-highway-muted uppercase">Diesel</span>
        <span class="text-white">{{ formatCurrencyFromCents(toCents(trip.fuelCostReais)) }}</span>
      </div>
      <div class="text-right">
        <span class="block text-[10px] text-highway-muted uppercase">Pedágio</span>
        <span class="text-white">{{ formatCurrencyFromCents(toCents(trip.tollCostReais)) }}</span>
      </div>
    </div>
  </article>
</template>
