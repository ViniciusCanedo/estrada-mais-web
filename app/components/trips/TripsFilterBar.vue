<script setup lang="ts">
import { computed, onUnmounted, ref, useId, watch } from 'vue'
import type { TripPeriodOption } from '#shared/schemas/trip.schema'

const props = defineProps<{
  search: string
  period: TripPeriodOption
  selectedState: string
  availableStates: readonly string[]
}>()

const emit = defineEmits<{
  'update:search': [value: string]
  'update:period': [value: TripPeriodOption]
  'update:selectedState': [value: string]
  create: []
}>()

const SEARCH_DEBOUNCE_MS = 150
const searchInputId = useId()
const periodSelectId = useId()
const localSearch = ref(props.search)
let debounceTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => props.search,
  (nextSearch) => {
    if (nextSearch !== localSearch.value) {
      localSearch.value = nextSearch
    }
  },
)

function clearDebounce(): void {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
}

onUnmounted(clearDebounce)

function handleSearchInput(event: Event): void {
  if (!(event.target instanceof HTMLInputElement)) {
    return
  }
  const value = event.target.value
  localSearch.value = value
  clearDebounce()

  if (value.trim().length === 0) {
    emit('update:search', '')
    return
  }

  debounceTimer = setTimeout(() => {
    emit('update:search', value)
  }, SEARCH_DEBOUNCE_MS)
}

function flushSearch(): void {
  clearDebounce()
  emit('update:search', localSearch.value)
}

function handlePeriodChange(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) {
    return
  }
  const value = event.target.value
  if (value === 'month' || value === 'last90days' || value === 'year') {
    emit('update:period', value)
  }
}

const stateTags = computed(() => ['TODOS', ...props.availableStates])
</script>

<template>
  <section
    aria-label="Filtros e ações de viagens"
    class="flex flex-col gap-4 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 lg:flex-row lg:items-center lg:justify-between"
  >
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div class="relative w-full sm:w-64">
        <label :for="searchInputId" class="block">
          <span class="sr-only">Buscar origem, destino ou NF-e</span>
          <UIcon
            name="i-lucide-search"
            class="pointer-events-none absolute top-3.5 left-2.5 size-4 text-highway-muted sm:top-2.5 sm:size-3.5"
          />
          <input
            :id="searchInputId"
            :value="localSearch"
            type="search"
            placeholder="Buscar origem, destino ou NF..."
            data-testid="trips-search-input"
            class="min-h-11 w-full rounded-sm border border-asphalt-border bg-asphalt-bg py-2 pr-3 pl-9 text-base text-white placeholder:text-highway-muted/60 focus:border-amber-default focus:outline-none sm:min-h-9 sm:py-1.5 sm:pl-8 sm:text-xs"
            @input="handleSearchInput"
            @keydown.enter="flushSearch"
          />
        </label>
      </div>

      <div class="w-full sm:w-auto">
        <label :for="periodSelectId" class="block">
          <span class="sr-only">Período de listagem</span>
          <select
            :id="periodSelectId"
            :value="period"
            data-testid="trips-period-select"
            class="min-h-11 w-full rounded-sm border border-asphalt-border bg-asphalt-bg px-3 py-2 text-base text-white focus:border-amber-default focus:outline-none sm:min-h-9 sm:w-auto sm:py-1.5 sm:text-xs"
            @change="handlePeriodChange"
          >
            <option value="month">Mês Selecionado</option>
            <option value="last90days">Últimos 90 dias</option>
            <option value="year">Ano Completo</option>
          </select>
        </label>
      </div>

      <div
        class="flex flex-wrap items-center gap-1.5 text-xs"
        role="group"
        aria-label="Filtrar por UF"
      >
        <span class="mr-1 font-mono text-[11px] text-highway-muted">ESTADOS:</span>
        <button
          v-for="uf in stateTags"
          :key="uf"
          type="button"
          :aria-pressed="selectedState === uf"
          :data-testid="`trips-state-filter-${uf}`"
          class="min-h-9 rounded-sm border bg-asphalt-bg px-2.5 py-1 font-mono text-xs transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 sm:text-[10px]"
          :class="
            selectedState === uf
              ? 'border-amber-default text-amber-default'
              : 'border-asphalt-border text-highway-muted hover:text-white'
          "
          @click="emit('update:selectedState', uf)"
        >
          {{ uf }}
        </button>
      </div>
    </div>

    <button
      type="button"
      data-testid="new-trip-btn"
      class="min-h-11 w-full rounded-sm bg-amber-default px-4 py-2 font-display text-sm font-semibold tracking-wider text-asphalt-bg uppercase shadow-xs transition-colors hover:bg-amber-hover sm:min-h-9 sm:w-auto sm:py-1.5 sm:text-xs"
      @click="emit('create')"
    >
      + Nova Viagem
    </button>
  </section>
</template>
