<script setup lang="ts">
import { computed } from 'vue'
import type { OutboxStatus } from '#shared/schemas/sync.schema'

const props = withDefaults(
  defineProps<{
    status: OutboxStatus
    compact?: boolean
    showSynced?: boolean
  }>(),
  {
    compact: false,
    showSynced: false,
  },
)

interface StatusPresentation {
  label: string
  badgeClass: string
  dotClass: string
}

const STATUS_META: Record<OutboxStatus, StatusPresentation> = {
  pendente: {
    label: 'Pendente',
    badgeClass: 'border-amber-default/40 bg-amber-default/15 text-amber-default',
    dotClass: 'bg-amber-default',
  },
  sincronizando: {
    label: 'Sincronizando',
    badgeClass: 'border-amber-default/40 bg-amber-default/15 text-amber-default',
    dotClass: 'bg-amber-default radar-pulse',
  },
  sincronizado: {
    label: 'Sincronizado',
    badgeClass: 'border-highway-green/30 bg-highway-green/10 text-highway-green',
    dotClass: 'bg-highway-green',
  },
  erro: {
    label: 'Erro',
    badgeClass: 'border-highway-red/40 bg-highway-red/15 text-highway-red',
    dotClass: 'bg-highway-red',
  },
  conflito: {
    label: 'Conflito',
    badgeClass: 'border-highway-red/50 bg-highway-red/20 text-highway-red',
    dotClass: 'bg-highway-red',
  },
}

const isVisible = computed(() => props.status !== 'sincronizado' || props.showSynced)
const presentation = computed(() => STATUS_META[props.status])
</script>

<template>
  <span
    v-if="isVisible"
    :data-testid="`item-sync-badge-${status}`"
    class="inline-flex items-center gap-1.5 rounded-sm border font-mono text-[10px] font-semibold whitespace-nowrap"
    :class="[presentation.badgeClass, compact ? 'px-1.5 py-0.5' : 'px-2 py-0.5']"
  >
    <span
      class="size-1.5 shrink-0 rounded-full"
      :class="presentation.dotClass"
      aria-hidden="true"
    />
    <span>{{ presentation.label }}</span>
  </span>
</template>
