<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    isOnline: boolean
    isHealthy: boolean
    lastSyncLabel: string
    pendingCount?: number
    conflictCount?: number
    isSyncing?: boolean
    testId?: string
  }>(),
  {
    pendingCount: 0,
    conflictCount: 0,
    isSyncing: false,
    testId: 'sync-status-indicator',
  },
)

const hasAttention = computed(() => props.conflictCount > 0)
const isSynced = computed(
  () => props.isOnline && props.isHealthy && props.pendingCount === 0 && !hasAttention.value,
)

const statusTitle = computed(() => {
  if (props.conflictCount > 0) {
    return `${props.conflictCount} CONFLITO(S) / ERRO`
  }
  if (props.isSyncing) {
    return 'SINCRONIZANDO...'
  }
  if (props.pendingCount > 0) {
    return `${props.pendingCount} PENDENTE(S)`
  }
  return isSynced.value ? 'SYNC OK' : 'OFFLINE / ERRO SYNC'
})

const titleColorClass = computed(() => {
  if (
    props.conflictCount > 0 ||
    (!isSynced.value && props.pendingCount === 0 && !props.isSyncing)
  ) {
    return 'text-highway-red'
  }
  if (props.isSyncing || props.pendingCount > 0) {
    return 'text-amber-default'
  }
  return 'text-white'
})

const dotColorClass = computed(() => {
  if (
    props.conflictCount > 0 ||
    (!isSynced.value && props.pendingCount === 0 && !props.isSyncing)
  ) {
    return 'bg-highway-red'
  }
  if (props.isSyncing || props.pendingCount > 0) {
    return 'bg-amber-default'
  }
  return 'bg-highway-green'
})

const statusSubtitle = computed(() => {
  if (isSynced.value) {
    return props.lastSyncLabel
  }
  if (props.conflictCount > 0) {
    return 'Revisar em Configurações'
  }
  if (props.pendingCount > 0) {
    return props.isOnline ? 'Aguardando envio' : 'Salvo localmente'
  }
  return props.isOnline ? 'Falha ao consultar API' : 'Sem conexão de rede'
})
</script>

<template>
  <div
    :data-testid="testId"
    class="flex items-center justify-between rounded-sm border border-asphalt-border bg-asphalt-bg p-2.5"
  >
    <div class="flex items-center gap-2">
      <div class="relative flex size-2.5 items-center justify-center">
        <span v-if="isSynced" class="absolute size-3.5 radar-pulse rounded-full bg-highway-green" />
        <span class="relative size-2 rounded-full" :class="dotColorClass" />
      </div>
      <div>
        <p class="font-mono text-[11px] font-semibold tracking-wider" :class="titleColorClass">
          {{ statusTitle }}
        </p>
        <p class="text-[10px] text-highway-muted">
          {{ statusSubtitle }}
        </p>
      </div>
    </div>

    <span
      class="rounded-sm border border-asphalt-border bg-asphalt-surface px-1.5 py-0.5 font-mono text-[10px]"
      :class="isOnline ? 'text-highway-green' : 'text-highway-red'"
    >
      {{ isOnline ? 'ONLINE' : 'OFFLINE' }}
    </span>
  </div>
</template>
