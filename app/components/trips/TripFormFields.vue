<script setup lang="ts">
import AppUnitInput from '../ui/AppUnitInput.vue'
import TripOdometerBox from './TripOdometerBox.vue'

export interface TripFormDraft {
  tripDate: string
  invoiceNumber: string
  origin: string
  destination: string
  freightValueReais: number | undefined
  cargoWeightTons: number | undefined
  tollCostReais: number | undefined
  kmStart: number | undefined
  kmEnd: number | undefined
  fuelLiters: number | undefined
  fuelCostReais: number | undefined
}

const formState = defineModel<TripFormDraft>({ required: true })

function parseNumberField(
  raw: string | number | undefined,
  defaultZero = false,
): number | undefined {
  if (raw === '' || raw === undefined) {
    return defaultZero ? 0 : undefined
  }
  const parsed = typeof raw === 'number' ? raw : Number(raw)
  if (Number.isFinite(parsed)) {
    return parsed
  }
  return defaultZero ? 0 : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UFormField label="Data da Viagem *" name="tripDate">
        <UInput
          v-model="formState.tripDate"
          type="date"
          :ui="{ base: 'min-h-11 text-base sm:min-h-9 sm:text-sm' }"
          class="w-full font-mono"
          data-testid="trip-date-input"
        />
      </UFormField>

      <UFormField label="Número da NF-e / Manifesto CT-e" name="invoiceNumber">
        <UInput
          v-model="formState.invoiceNumber"
          type="text"
          placeholder="Ex: 10824"
          :ui="{ base: 'min-h-11 text-base sm:min-h-9 sm:text-sm' }"
          class="w-full font-mono"
          data-testid="trip-invoice-input"
        />
      </UFormField>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UFormField label="Cidade de Origem (Cidade, UF) *" name="origin">
        <UInput
          v-model="formState.origin"
          type="text"
          placeholder="Ex: Santos, SP"
          :ui="{ base: 'min-h-11 text-base sm:min-h-9 sm:text-sm' }"
          class="w-full"
          data-testid="trip-origin-input"
        />
      </UFormField>

      <UFormField label="Cidade de Destino (Cidade, UF) *" name="destination">
        <UInput
          v-model="formState.destination"
          type="text"
          placeholder="Ex: Rondonópolis, MT"
          :ui="{ base: 'min-h-11 text-base sm:min-h-9 sm:text-sm' }"
          class="w-full"
          data-testid="trip-destination-input"
        />
      </UFormField>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <UFormField name="cargoWeightTons">
        <AppUnitInput
          :model-value="formState.cargoWeightTons ?? ''"
          label="Peso da Carga"
          suffix="ton"
          type="number"
          step="0.1"
          placeholder="32.5"
          data-testid="trip-cargo-input"
          @update:model-value="formState.cargoWeightTons = parseNumberField($event)"
        />
      </UFormField>

      <UFormField name="freightValueReais">
        <AppUnitInput
          :model-value="formState.freightValueReais ?? 0"
          label="Valor do Frete Bruto (R$)"
          prefix="R$"
          type="number"
          step="0.01"
          placeholder="18500.00"
          data-testid="trip-freight-input"
          @update:model-value="formState.freightValueReais = parseNumberField($event, true)"
        />
      </UFormField>

      <UFormField name="tollCostReais">
        <AppUnitInput
          :model-value="formState.tollCostReais ?? 0"
          label="Custo de Pedágios no Percurso"
          prefix="R$"
          type="number"
          step="0.01"
          placeholder="380.00"
          data-testid="trip-toll-input"
          @update:model-value="formState.tollCostReais = parseNumberField($event, true)"
        />
      </UFormField>
    </div>

    <TripOdometerBox
      v-model:km-start="formState.kmStart"
      v-model:km-end="formState.kmEnd"
      v-model:fuel-liters="formState.fuelLiters"
      v-model:fuel-cost-reais="formState.fuelCostReais"
      :toll-cost-reais="formState.tollCostReais"
    />
  </div>
</template>
