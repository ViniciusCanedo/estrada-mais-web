<script setup lang="ts">
import type { ExpenseDto } from '#shared/schemas/expense.schema'
import type { TripDto } from '#shared/schemas/trip.schema'
import { toCents, toMilliKmL } from '#shared/utils/units'
import { EXPENSE_CATEGORY_META, PAYMENT_METHOD_META } from '~/utils/expenses'
import {
  formatCurrencyFromCents,
  formatDateBr,
  formatKm,
  formatKmPerLiterFromMilli,
} from '~/utils/formatters'

defineProps<{
  trips: readonly TripDto[]
  expenses: readonly ExpenseDto[]
}>()
</script>

<template>
  <div class="space-y-6">
    <p class="font-mono text-xs text-neutral-500 sm:hidden print:hidden">
      Deslize horizontalmente nas tabelas para visualizar todas as colunas da folha A4.
    </p>

    <section data-testid="print-trips-section" class="space-y-2">
      <h2 class="font-display text-base font-bold text-neutral-900 uppercase">
        2. Viagens Registradas ({{ trips.length }})
      </h2>
      <p v-if="trips.length === 0" class="font-mono text-xs text-neutral-600">
        Nenhuma viagem registrada nesta competência.
      </p>
      <div v-else class="overflow-x-auto print:overflow-visible">
        <table
          data-testid="print-trips-table"
          class="w-full min-w-155 border-collapse text-left text-xs print:min-w-0"
        >
          <thead>
            <tr class="border-b-2 border-neutral-900 font-mono text-[11px] text-neutral-700">
              <th scope="col" class="py-2 pr-2">DATA</th>
              <th scope="col" class="py-2 pr-2">NF-E</th>
              <th scope="col" class="py-2 pr-2">ROTA</th>
              <th scope="col" class="py-2 pr-2 text-right">DISTÂNCIA</th>
              <th scope="col" class="py-2 pr-2 text-right">MÉDIA</th>
              <th scope="col" class="py-2 text-right">FRETE BRUTO</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-200 font-mono">
            <tr v-for="trip in trips" :key="trip.id">
              <td class="py-1.5 pr-2 whitespace-nowrap">{{ formatDateBr(trip.tripDate) }}</td>
              <td class="py-1.5 pr-2 whitespace-nowrap">
                {{ trip.invoiceNumber ? `#${trip.invoiceNumber}` : '—' }}
              </td>
              <td class="py-1.5 pr-2 font-sans">{{ trip.origin }} &rarr; {{ trip.destination }}</td>
              <td class="py-1.5 pr-2 text-right whitespace-nowrap">
                {{ formatKm(trip.distanceKm) }}
              </td>
              <td class="py-1.5 pr-2 text-right whitespace-nowrap">
                {{ formatKmPerLiterFromMilli(toMilliKmL(trip.kmPerLiter)) }}
              </td>
              <td class="py-1.5 text-right font-semibold whitespace-nowrap">
                {{ formatCurrencyFromCents(toCents(trip.freightValueReais)) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section data-testid="print-expenses-section" class="space-y-2">
      <h2 class="font-display text-base font-bold text-neutral-900 uppercase">
        3. Lançamentos de Despesas ({{ expenses.length }})
      </h2>
      <p v-if="expenses.length === 0" class="font-mono text-xs text-neutral-600">
        Nenhuma despesa registrada nesta competência.
      </p>
      <div v-else class="overflow-x-auto print:overflow-visible">
        <table
          data-testid="print-expenses-table"
          class="w-full min-w-165 border-collapse text-left text-xs print:min-w-0"
        >
          <thead>
            <tr class="border-b-2 border-neutral-900 font-mono text-[11px] text-neutral-700">
              <th scope="col" class="py-2 pr-2">DATA</th>
              <th scope="col" class="py-2 pr-2">CATEGORIA</th>
              <th scope="col" class="py-2 pr-2">DESCRIÇÃO</th>
              <th scope="col" class="py-2 pr-2">PAGAMENTO</th>
              <th scope="col" class="py-2 pr-2">COMPROVANTE</th>
              <th scope="col" class="py-2 text-right">VALOR</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-200 font-mono">
            <tr v-for="expense in expenses" :key="expense.id">
              <td class="py-1.5 pr-2 whitespace-nowrap">{{ formatDateBr(expense.expenseDate) }}</td>
              <td class="py-1.5 pr-2 whitespace-nowrap">
                {{ EXPENSE_CATEGORY_META[expense.category].badgeLabel }}
              </td>
              <td class="py-1.5 pr-2 font-sans">{{ expense.description }}</td>
              <td class="py-1.5 pr-2 whitespace-nowrap">
                {{ PAYMENT_METHOD_META[expense.paymentMethod].tableLabel }}
              </td>
              <td class="py-1.5 pr-2">{{ expense.receiptReference ?? 'Sem comprovante' }}</td>
              <td class="py-1.5 text-right font-semibold whitespace-nowrap">
                {{ formatCurrencyFromCents(toCents(expense.amountReais)) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
