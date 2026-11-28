<script setup lang="ts">
import type { ExpenseDto } from '#shared/schemas/expense.schema'
import { toCents, toDeciliters } from '#shared/utils/units'
import type { ExpenseRecord } from '~/utils/expenses-offline'
import { EXPENSE_CATEGORY_META, PAYMENT_METHOD_META, getReceiptBadgeClass } from '~/utils/expenses'
import {
  formatCurrencyFromCents,
  formatDateBr,
  formatLitersFromDeciliters,
} from '~/utils/formatters'
import ItemSyncBadge from '../ui/ItemSyncBadge.vue'

withDefaults(
  defineProps<{
    expense: ExpenseRecord
    deletingId?: number | null
  }>(),
  {
    deletingId: null,
  },
)

const emit = defineEmits<{
  edit: [expense: ExpenseDto]
  delete: [expense: ExpenseDto]
}>()
</script>

<template>
  <article
    data-testid="expense-mobile-card"
    class="space-y-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-4"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0 space-y-1.5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-mono text-xs text-highway-muted">
            {{ formatDateBr(expense.expenseDate) }}
          </span>
          <span
            class="inline-block rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold"
            :class="EXPENSE_CATEGORY_META[expense.category].badgeClass"
          >
            {{ EXPENSE_CATEGORY_META[expense.category].badgeLabel }}
          </span>
          <ItemSyncBadge v-if="expense.syncStatus" :status="expense.syncStatus" />
        </div>
        <h3 class="font-sans text-sm font-medium wrap-break-word text-white">
          {{ expense.description }}
        </h3>
      </div>

      <div class="flex shrink-0 items-center gap-1">
        <button
          type="button"
          title="Editar"
          :aria-label="`Editar despesa ${expense.description}`"
          class="flex min-h-11 min-w-11 items-center justify-center rounded-sm text-highway-muted transition-colors hover:bg-asphalt-elevated hover:text-amber-default"
          @click="emit('edit', expense)"
        >
          <UIcon name="i-lucide-pencil" class="size-4" />
        </button>
        <button
          type="button"
          title="Excluir"
          :aria-label="`Excluir despesa ${expense.description}`"
          :disabled="deletingId === expense.id"
          class="flex min-h-11 min-w-11 items-center justify-center rounded-sm text-highway-muted transition-colors hover:bg-asphalt-elevated hover:text-highway-red disabled:opacity-50"
          @click="emit('delete', expense)"
        >
          <UIcon name="i-lucide-trash-2" class="size-4" />
        </button>
      </div>
    </div>

    <div
      class="flex flex-wrap items-center justify-between gap-2 border-t border-asphalt-border/60 pt-3 font-mono text-xs"
    >
      <div class="space-y-0.5">
        <span class="block text-sm font-bold text-white">
          {{ formatCurrencyFromCents(toCents(expense.amountReais)) }}
        </span>
        <span class="block text-[11px] text-highway-muted">
          {{ PAYMENT_METHOD_META[expense.paymentMethod].tableLabel }}
          <template v-if="expense.fuelLiters !== null">
            • {{ formatLitersFromDeciliters(toDeciliters(expense.fuelLiters)) }}
          </template>
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <span
          v-if="expense.isTripLinked"
          class="inline-flex items-center rounded-sm border border-amber-default/30 bg-amber-default/10 px-1.5 py-0.5 text-[10px] text-amber-default"
        >
          Viagem #{{ expense.tripId }}
        </span>
        <span
          class="rounded-sm px-1.5 py-0.5 text-[10px]"
          :class="getReceiptBadgeClass(expense.receiptBadgeType)"
        >
          {{ expense.receiptReference ?? 'Sem comprovante' }}
        </span>
      </div>
    </div>
  </article>
</template>
