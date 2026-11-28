<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { computed, reactive, watch } from 'vue'
import {
  expensePayloadSchema,
  type ExpenseDto,
  type ExpensePayloadInput,
} from '#shared/schemas/expense.schema'
import {
  buildExpenseFormState,
  normalizeExpensePayload,
  type ExpenseFormState,
} from '../../utils/expenses'
import AppResponsiveOverlay from '../layout/AppResponsiveOverlay.vue'
import AppRoadDivider from '../ui/AppRoadDivider.vue'
import ExpenseFormFields from './ExpenseFormFields.vue'

const open = defineModel<boolean>('open', { default: false })

const props = withDefaults(
  defineProps<{
    editingExpense?: ExpenseDto | null
    defaultDate: string
    saving?: boolean
    errorMessage?: string | null
  }>(),
  {
    editingExpense: null,
    saving: false,
    errorMessage: null,
  },
)

const emit = defineEmits<{
  submit: [payload: ExpensePayloadInput]
}>()

const formState = reactive<ExpenseFormState>(
  buildExpenseFormState(props.editingExpense, props.defaultDate),
)

const isEditing = computed(() => props.editingExpense !== null)

watch(
  () => [open.value, props.editingExpense, props.defaultDate] as const,
  ([isOpen, nextEditing, nextDefaultDate]) => {
    if (isOpen) {
      Object.assign(formState, buildExpenseFormState(nextEditing, nextDefaultDate))
    }
  },
)

watch(
  () => formState.category,
  (nextCategory) => {
    if (nextCategory !== 'combustivel') {
      formState.fuelLiters = null
    }
  },
)

function handleSubmit(event: FormSubmitEvent<ExpensePayloadInput>): void {
  emit('submit', normalizeExpensePayload(event.data))
}
</script>

<template>
  <AppResponsiveOverlay
    v-model:open="open"
    :title="isEditing ? 'Editar Despesa' : 'Lançar Nova Despesa'"
    description="Registro contábil de combustível, oficina e diárias"
    max-width-class="max-w-xl"
    accent-border-class="border-2 border-expense-blue/70"
  >
    <div data-testid="modal-log-expense" class="space-y-4">
      <AppRoadDivider subtle />

      <UAlert
        v-if="errorMessage"
        color="error"
        variant="subtle"
        data-testid="expense-modal-error"
        :title="errorMessage"
      />

      <UForm
        :schema="expensePayloadSchema"
        :state="formState"
        class="space-y-4"
        @submit="handleSubmit"
      >
        <ExpenseFormFields v-model="formState" />

        <div
          class="flex flex-col-reverse gap-2 border-t border-asphalt-border pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3"
        >
          <UButton
            type="button"
            label="Cancelar"
            color="neutral"
            variant="outline"
            data-testid="expense-cancel-btn"
            class="min-h-11 w-full justify-center sm:min-h-9 sm:w-auto"
            @click="open = false"
          />
          <UButton
            type="submit"
            :loading="saving"
            :label="isEditing ? 'Salvar Alterações' : 'Salvar Despesa'"
            data-testid="expense-submit-btn"
            class="min-h-11 w-full justify-center bg-expense-blue font-display text-sm font-semibold tracking-wider text-asphalt-bg uppercase hover:bg-expense-blue-dark sm:min-h-9 sm:w-auto"
          />
        </div>
      </UForm>
    </div>
  </AppResponsiveOverlay>
</template>
