<script setup lang="ts">
import { computed } from 'vue'
import { useCompetencePeriod } from '~/composables/useCompetencePeriod'
import { useGlobalModals } from '~/composables/useGlobalModals'

const props = withDefaults(
  defineProps<{
    isOnline: boolean
    isHealthy: boolean
    pendingCount?: number
    conflictCount?: number
    isDev?: boolean
  }>(),
  {
    pendingCount: 0,
    conflictCount: 0,
    isDev: () => import.meta.dev,
  },
)

const ROUTE_TITLES: Record<string, string> = {
  '/': 'PAINEL',
  '/trips': 'VIAGENS',
  '/expenses': 'DESPESAS',
  '/settings': 'AJUSTES',
  '/design-system': 'DESIGN',
}

const route = useRoute()
const { formattedMonthLabel, previousMonth, nextMonth } = useCompetencePeriod()
const { openTripModal, openExpenseModal } = useGlobalModals()

const routeTitle = computed(() => ROUTE_TITLES[route.path] ?? 'ESTRADA+')
const showDesignSystem = computed(() => props.isDev ?? import.meta.dev)
const attentionCount = computed(() => props.pendingCount + props.conflictCount)

const syncPillLabel = computed(() => {
  if (props.conflictCount > 0) {
    return `${props.conflictCount} CONFLITO`
  }
  if (props.pendingCount > 0) {
    return `${props.pendingCount} PENDENTE`
  }
  if (!props.isOnline) {
    return 'OFFLINE'
  }
  return props.isHealthy ? 'ONLINE' : 'ERRO SYNC'
})

const syncPillClass = computed(() => {
  if (
    props.conflictCount > 0 ||
    (!props.isOnline && props.pendingCount === 0) ||
    !props.isHealthy
  ) {
    return 'border-highway-red/40 bg-highway-red/10 text-highway-red'
  }
  if (props.pendingCount > 0) {
    return 'border-amber-default/40 bg-amber-default/10 text-amber-default'
  }
  return 'border-highway-green/30 bg-highway-green/10 text-highway-green'
})
</script>

<template>
  <header data-testid="mobile-top-bar" class="sticky top-0 z-20 shrink-0 lg:hidden">
    <div
      class="flex items-center justify-between gap-2 border-b border-asphalt-border bg-asphalt-surface/95 px-4 py-2 pt-safe backdrop-blur-sm"
    >
      <div class="flex min-w-0 items-center gap-2.5">
        <NuxtLink
          to="/"
          aria-label="Ir para Painel Principal"
          class="flex size-8 shrink-0 items-center justify-center rounded-sm bg-amber-default font-display text-sm font-bold text-asphalt-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
        >
          E+
        </NuxtLink>
        <span class="truncate font-display text-lg font-bold tracking-wide text-white uppercase">
          {{ routeTitle }}
        </span>
        <NuxtLink
          v-if="showDesignSystem"
          to="/design-system"
          data-testid="mobile-nav-design-system"
          class="inline-flex min-h-8 shrink-0 items-center rounded-sm border border-amber-default/40 bg-amber-default/15 px-1.5 font-mono text-[10px] font-semibold text-amber-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
        >
          SPEC
        </NuxtLink>
      </div>

      <div class="flex shrink-0 items-center gap-1.5">
        <NuxtLink
          to="/settings#offline-sync"
          data-testid="mobile-sync-status-btn"
          aria-label="Status de sincronização"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-sm border px-2.5 font-mono text-[10px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
          :class="syncPillClass"
        >
          <span
            class="size-1.5 rounded-full bg-current"
            :class="{ 'radar-pulse': isOnline && isHealthy && attentionCount === 0 }"
            aria-hidden="true"
          />
          <span class="whitespace-nowrap">{{ syncPillLabel }}</span>
        </NuxtLink>

        <NuxtLink
          to="/settings"
          aria-label="Configurações e perfil"
          data-testid="mobile-settings-btn"
          class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-asphalt-border bg-asphalt-bg text-highway-muted transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
        >
          <UIcon name="i-lucide-sliders-horizontal" class="size-4" />
        </NuxtLink>
      </div>
    </div>

    <div
      class="flex items-center justify-between gap-2 border-b border-asphalt-border bg-asphalt-bg px-3 py-1"
    >
      <div class="flex min-w-0 items-center gap-1">
        <button
          type="button"
          aria-label="Mês anterior"
          data-testid="mobile-prev-month-btn"
          class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm font-mono text-sm text-highway-muted transition-colors hover:bg-asphalt-surface hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
          @click="previousMonth()"
        >
          &larr;
        </button>
        <span
          data-testid="mobile-active-competence-label"
          class="truncate font-mono text-xs font-semibold text-white uppercase"
        >
          {{ formattedMonthLabel }}
        </span>
        <button
          type="button"
          aria-label="Próximo mês"
          data-testid="mobile-next-month-btn"
          class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm font-mono text-sm text-highway-muted transition-colors hover:bg-asphalt-surface hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
          @click="nextMonth()"
        >
          &rarr;
        </button>
      </div>

      <div class="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          aria-label="Lançar Despesa"
          data-testid="mobile-open-expense-modal-btn"
          class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-expense-blue/60 bg-expense-blue/10 px-2.5 font-mono text-xs font-semibold text-expense-blue transition-colors hover:bg-expense-blue/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
          @click="openExpenseModal()"
        >
          <UIcon name="i-lucide-plus" class="size-3.5" />
          <span class="ml-1 hidden sm:inline">Despesa</span>
        </button>
        <button
          type="button"
          aria-label="Registrar Viagem"
          data-testid="mobile-open-trip-modal-btn"
          class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm bg-amber-default px-2.5 font-mono text-xs font-semibold text-asphalt-bg transition-colors hover:bg-amber-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
          @click="openTripModal()"
        >
          <UIcon name="i-lucide-plus" class="size-3.5" />
          <span class="ml-1 hidden sm:inline">Viagem</span>
        </button>
      </div>
    </div>
  </header>
</template>
