<script setup lang="ts">
import { computed, useId } from 'vue'
import {
  EXPENSE_CATEGORY_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  type ExpenseFormState,
} from '../../utils/expenses'
import AppUnitInput from '../ui/AppUnitInput.vue'

const formState = defineModel<ExpenseFormState>({ required: true })

const categorySelectId = useId()
const paymentSelectId = useId()
const isFuelCategory = computed(() => formState.value.category === 'combustivel')

const fuelLitersInput = computed<string | number>({
  get: () => formState.value.fuelLiters ?? '',
  set: (value) => {
    if (value === '' || value === null) {
      formState.value.fuelLiters = null
      return
    }
    const parsed = typeof value === 'number' ? value : Number(value)
    formState.value.fuelLiters = Number.isFinite(parsed) ? parsed : null
  },
})

const amountReaisInput = computed<string | number>({
  get: () => formState.value.amountReais ?? '',
  set: (value) => {
    if (value === '' || value === null) {
      formState.value.amountReais = undefined
      return
    }
    const parsed = typeof value === 'number' ? value : Number(value)
    formState.value.amountReais = Number.isFinite(parsed) ? parsed : undefined
  },
})
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UFormField name="category">
        <label :for="categorySelectId" class="block space-y-1.5">
          <span class="block font-mono text-xs text-highway-muted">Categoria da Despesa *</span>
          <select
            :id="categorySelectId"
            v-model="formState.category"
            data-testid="expense-category-select"
            class="min-h-11 w-full rounded-sm border border-asphalt-border bg-asphalt-bg px-3 py-2 text-base text-white outline-none focus:border-expense-blue sm:min-h-9 sm:text-sm"
          >
            <option v-for="item in EXPENSE_CATEGORY_OPTIONS" :key="item.value" :value="item.value">
              {{ item.formLabel }}
            </option>
          </select>
        </label>
      </UFormField>

      <UFormField label="Data *" name="expenseDate" required>
        <UInput
          v-model="formState.expenseDate"
          type="date"
          :ui="{ base: 'min-h-11 text-base sm:min-h-9 sm:text-sm' }"
          class="w-full font-mono"
          data-testid="expense-date-input"
        />
      </UFormField>
    </div>

    <UFormField label="Estabelecimento / Descrição *" name="description" required>
      <UInput
        v-model="formState.description"
        type="text"
        placeholder="Ex: Posto Graal KM 120 ou Borracharia do Zé"
        :ui="{ base: 'min-h-11 text-base sm:min-h-9 sm:text-sm' }"
        class="w-full"
        data-testid="expense-description-input"
      />
    </UFormField>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UFormField name="fuelLiters">
        <AppUnitInput
          v-model="fuelLitersInput"
          label="Litros (Se combustível)"
          suffix="L"
          tone="expense"
          type="number"
          step="0.1"
          placeholder="Ex: 350.0"
          :disabled="!isFuelCategory"
          data-testid="expense-liters-input"
        />
      </UFormField>

      <UFormField name="amountReais">
        <AppUnitInput
          v-model="amountReaisInput"
          label="Valor Total Pago (R$) *"
          prefix="R$"
          tone="expense"
          active
          type="number"
          step="0.01"
          placeholder="1680.00"
          data-testid="expense-amount-input"
        />
      </UFormField>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UFormField name="paymentMethod">
        <label :for="paymentSelectId" class="block space-y-1.5">
          <span class="block font-mono text-xs text-highway-muted">Forma de Pagamento</span>
          <select
            :id="paymentSelectId"
            v-model="formState.paymentMethod"
            data-testid="expense-payment-select"
            class="min-h-11 w-full rounded-sm border border-asphalt-border bg-asphalt-bg px-3 py-2 text-base text-white outline-none focus:border-expense-blue sm:min-h-9 sm:text-sm"
          >
            <option
              v-for="method in PAYMENT_METHOD_OPTIONS"
              :key="method.value"
              :value="method.value"
            >
              {{ method.formLabel }}
            </option>
          </select>
        </label>
      </UFormField>

      <UFormField label="Número do Cupom / NF-e" name="receiptReference">
        <UInput
          v-model="formState.receiptReference"
          type="text"
          placeholder="Ex: NF-e 99241"
          :ui="{ base: 'min-h-11 text-base sm:min-h-9 sm:text-sm' }"
          class="w-full font-mono"
          data-testid="expense-receipt-input"
        />
      </UFormField>
    </div>
  </div>
</template>
