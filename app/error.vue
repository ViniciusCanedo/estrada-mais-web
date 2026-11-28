<script setup lang="ts">
import type { NuxtError } from '#app'
import { computed, onMounted, ref } from 'vue'

const props = defineProps<{
  error: NuxtError
}>()

const isOffline = ref(false)

onMounted(() => {
  if (typeof navigator !== 'undefined') {
    isOffline.value = !navigator.onLine
  }
})

const statusLabel = computed(() => props.error.status ?? 500)
const errorMessage = computed(
  () => props.error.message || 'Ocorreu uma falha inesperada na rota solicitada.',
)

async function handleBackHome(): Promise<void> {
  await clearError({ redirect: '/' })
}
</script>

<template>
  <div
    class="flex min-h-dvh items-center justify-center bg-asphalt-bg p-4 pt-safe px-safe pb-safe text-highway-fg sm:p-6"
  >
    <div
      class="w-full max-w-md rounded-lg border border-asphalt-border bg-asphalt-surface p-5 sm:p-6"
    >
      <div class="space-y-2">
        <span class="font-mono text-xs tracking-widest text-amber-default uppercase">
          ESTRADA+ • ALERTA DE ROTA
        </span>
        <h1 class="font-display text-3xl font-bold text-white uppercase sm:text-4xl">
          Erro {{ statusLabel }}
        </h1>
        <p class="text-sm text-highway-muted">
          {{ errorMessage }}
        </p>
        <p
          v-if="isOffline"
          data-testid="error-offline-hint"
          class="rounded-sm border border-amber-default/30 bg-asphalt-bg p-2.5 font-mono text-xs text-amber-default"
        >
          Sem conexão de rede. Retorne a uma rota já carregada em cache ou reconecte-se para
          continuar.
        </p>
      </div>

      <div class="my-5 road-divider" aria-hidden="true" />

      <div class="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <NuxtLink
          to="/"
          class="inline-flex min-h-11 items-center justify-center font-mono text-xs text-highway-muted underline hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
        >
          Ir para início
        </NuxtLink>
        <button
          type="button"
          class="min-h-11 w-full rounded-sm bg-amber-default px-4 py-2 font-display text-xs font-semibold tracking-wider text-asphalt-bg uppercase transition-colors hover:bg-amber-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default sm:w-auto"
          @click="handleBackHome"
        >
          Voltar ao Painel Principal
        </button>
      </div>
    </div>
  </div>
</template>
