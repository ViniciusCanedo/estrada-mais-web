<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { computed, reactive, watch } from 'vue'
import { tripPayloadSchema, type TripDto, type TripPayloadInput } from '#shared/schemas/trip.schema'
import AppResponsiveOverlay from '../layout/AppResponsiveOverlay.vue'
import AppRoadDivider from '../ui/AppRoadDivider.vue'
import TripFormFields, { type TripFormDraft } from './TripFormFields.vue'

const open = defineModel<boolean>('open', { default: false })

const props = withDefaults(
  defineProps<{
    editingTrip?: TripDto | null
    defaultMonth?: string
    saving?: boolean
    errorMessage?: string | null
    portal?: boolean
  }>(),
  {
    editingTrip: null,
    defaultMonth: '2026-09',
    saving: false,
    errorMessage: null,
    portal: true,
  },
)

const emit = defineEmits<{
  submit: [payload: TripPayloadInput]
  close: []
}>()

function buildInitialDraft(trip: TripDto | null, month: string): TripFormDraft {
  if (trip) {
    return {
      tripDate: trip.tripDate,
      invoiceNumber: trip.invoiceNumber ?? '',
      origin: trip.origin,
      destination: trip.destination,
      freightValueReais: trip.freightValueReais,
      cargoWeightTons: trip.cargoWeightTons ?? undefined,
      tollCostReais: trip.tollCostReais,
      kmStart: trip.kmStart,
      kmEnd: trip.kmEnd,
      fuelLiters: trip.fuelLiters,
      fuelCostReais: trip.fuelCostReais,
    }
  }
  const defaultDay = month === '2026-09' ? '17' : '01'
  return {
    tripDate: `${month}-${defaultDay}`,
    invoiceNumber: '',
    origin: '',
    destination: '',
    freightValueReais: 0,
    cargoWeightTons: undefined,
    tollCostReais: 0,
    kmStart: undefined,
    kmEnd: undefined,
    fuelLiters: undefined,
    fuelCostReais: undefined,
  }
}

const formState = reactive<TripFormDraft>(buildInitialDraft(props.editingTrip, props.defaultMonth))

watch(
  () => [open.value, props.editingTrip, props.defaultMonth] as const,
  ([isOpen, nextTrip, nextMonth]) => {
    if (isOpen) {
      Object.assign(formState, buildInitialDraft(nextTrip, nextMonth))
    }
  },
)

const isEditing = computed(() => props.editingTrip !== null)
const modalTitle = computed(() => (isEditing.value ? 'Editar Viagem' : 'Registrar Nova Viagem'))

function handleSubmit(event: FormSubmitEvent<TripPayloadInput>): void {
  emit('submit', event.data)
}
</script>

<template>
  <AppResponsiveOverlay
    v-model:open="open"
    :title="modalTitle"
    description="Telemetria de percurso, abastecimento e pesagem"
    :portal="portal"
    max-width-class="max-w-2xl"
    accent-border-class="border-2 border-amber-default/70"
  >
    <div data-testid="modal-log-trip" class="space-y-4">
      <AppRoadDivider />

      <UAlert
        v-if="errorMessage"
        color="error"
        variant="subtle"
        data-testid="trip-modal-error"
        :title="errorMessage"
      />

      <UForm
        :schema="tripPayloadSchema"
        :state="formState"
        class="space-y-4"
        @submit="handleSubmit"
      >
        <TripFormFields v-model="formState" />

        <div
          class="flex flex-col-reverse gap-2 border-t border-asphalt-border pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3"
        >
          <UButton
            type="button"
            label="Cancelar"
            color="neutral"
            variant="outline"
            data-testid="trip-modal-cancel-btn"
            class="min-h-11 w-full justify-center sm:min-h-9 sm:w-auto"
            @click="emit('close')"
          />
          <UButton
            type="submit"
            :loading="saving"
            :label="isEditing ? 'Salvar Alterações' : 'Salvar Viagem no Painel'"
            color="primary"
            data-testid="trip-modal-submit-btn"
            class="min-h-11 w-full justify-center font-display font-semibold tracking-wider uppercase sm:min-h-9 sm:w-auto"
          />
        </div>
      </UForm>
    </div>
  </AppResponsiveOverlay>
</template>
