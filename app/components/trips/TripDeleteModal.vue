<script setup lang="ts">
import type { TripDto } from '#shared/schemas/trip.schema'
import AppResponsiveOverlay from '../layout/AppResponsiveOverlay.vue'

const open = defineModel<boolean>('open', { default: false })

withDefaults(
  defineProps<{
    trip: TripDto | null
    deleting?: boolean
    portal?: boolean
  }>(),
  {
    deleting: false,
    portal: true,
  },
)

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <AppResponsiveOverlay
    v-model:open="open"
    title="Excluir Viagem"
    description="Esta ação também removerá os lançamentos de diesel e pedágio vinculados."
    :portal="portal"
    max-width-class="max-w-md"
    accent-border-class="border border-highway-red/60"
  >
    <p v-if="trip" data-testid="delete-trip-confirm-text" class="text-sm text-highway-fg">
      Confirma a exclusão da viagem
      <strong class="text-white">{{ trip.origin }} → {{ trip.destination }}</strong
      >?
    </p>

    <template #footer>
      <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
        <UButton
          type="button"
          label="Cancelar"
          color="neutral"
          variant="outline"
          data-testid="cancel-delete-trip-btn"
          class="min-h-11 w-full justify-center sm:min-h-9 sm:w-auto"
          @click="emit('cancel')"
        />
        <UButton
          type="button"
          label="Confirmar Exclusão"
          color="error"
          :loading="deleting"
          data-testid="confirm-delete-trip-btn"
          class="min-h-11 w-full justify-center sm:min-h-9 sm:w-auto"
          @click="emit('confirm')"
        />
      </div>
    </template>
  </AppResponsiveOverlay>
</template>
