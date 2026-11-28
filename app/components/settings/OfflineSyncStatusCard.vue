<script setup lang="ts">
import { computed } from 'vue'
import { useAuthSession } from '~/composables/useAuthSession'
import { useNetworkStatus } from '~/composables/useNetworkStatus'
import { useOfflineOutbox } from '~/composables/useOfflineOutbox'
import ItemSyncBadge from '../ui/ItemSyncBadge.vue'

const { user } = useAuthSession()
const { isOnline, isSyncing, pendingCount, errorCount, conflictCount, triggerSync } =
  useNetworkStatus()
const outbox = useOfflineOutbox()

const hasItems = computed(() => outbox.items.value.length > 0)
const statusLabel = computed(() => {
  if (!isOnline.value) {
    return 'Modo Offline Ativo'
  }
  if (isSyncing.value) {
    return 'Sincronizando alterações...'
  }
  return 'Conectado ao Servidor'
})

async function handleSyncNow(): Promise<void> {
  await triggerSync('manual')
}

async function handleRetry(itemId: string): Promise<void> {
  if (!user.value?.id) {
    return
  }
  await outbox.retryItem(user.value.id, itemId)
  await triggerSync('manual')
}

async function handleDiscard(itemId: string): Promise<void> {
  if (!user.value?.id) {
    return
  }
  await outbox.discardItem(user.value.id, itemId)
}

async function handleResolveConflict(
  itemId: string,
  resolution: 'overwrite_server' | 'keep_server',
): Promise<void> {
  if (!user.value?.id) {
    return
  }
  await outbox.resolveConflict(user.value.id, itemId, resolution)
  if (resolution === 'overwrite_server' && isOnline.value) {
    await triggerSync('manual')
  }
}
</script>

<template>
  <section
    id="offline-sync"
    data-testid="settings-offline-sync-card"
    class="space-y-4 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 sm:p-6"
  >
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="flex items-center gap-2 font-display text-lg tracking-wide text-white uppercase">
          <UIcon name="i-lucide-refresh-cw" class="size-4 text-amber-default" />
          <span>Sincronização Offline</span>
        </h2>
        <p class="mt-0.5 font-mono text-xs text-highway-muted">{{ statusLabel }}</p>
      </div>

      <UButton
        type="button"
        color="primary"
        variant="outline"
        icon="i-lucide-refresh-cw"
        :loading="isSyncing"
        :disabled="!isOnline || isSyncing"
        label="Sincronizar Agora"
        data-testid="settings-sync-now-btn"
        class="min-h-11 w-full justify-center font-mono text-xs sm:min-h-9 sm:w-auto"
        @click="handleSyncNow"
      />
    </div>

    <div class="grid grid-cols-3 gap-2 font-mono text-xs">
      <div class="rounded-sm border border-asphalt-border bg-asphalt-bg p-3 text-center">
        <span class="block text-[10px] text-highway-muted uppercase">Pendentes</span>
        <span class="text-base font-bold text-amber-default">{{ pendingCount }}</span>
      </div>
      <div class="rounded-sm border border-asphalt-border bg-asphalt-bg p-3 text-center">
        <span class="block text-[10px] text-highway-muted uppercase">Conflitos</span>
        <span class="text-base font-bold text-amber-default">{{ conflictCount }}</span>
      </div>
      <div class="rounded-sm border border-asphalt-border bg-asphalt-bg p-3 text-center">
        <span class="block text-[10px] text-highway-muted uppercase">Erros</span>
        <span class="text-base font-bold text-highway-red">{{ errorCount }}</span>
      </div>
    </div>

    <p v-if="!hasItems" class="font-mono text-xs text-highway-muted">
      Nenhuma alteração pendente na fila local.
    </p>

    <ul v-else class="space-y-2">
      <li
        v-for="item in outbox.items.value"
        :key="item.id"
        class="space-y-2 rounded-sm border border-asphalt-border bg-asphalt-bg p-3 font-mono text-xs"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-white uppercase">
            {{ item.entityType === 'trip' ? 'Viagem' : 'Despesa' }} • {{ item.operation }}
          </span>
          <ItemSyncBadge :status="item.status" />
        </div>

        <p v-if="item.lastError" class="text-[11px] text-highway-red">{{ item.lastError }}</p>

        <div class="flex flex-wrap gap-2">
          <UButton
            v-if="item.status === 'erro'"
            size="xs"
            color="primary"
            variant="outline"
            label="Tentar Novamente"
            class="min-h-9"
            @click="handleRetry(item.id)"
          />
          <template v-if="item.status === 'conflito'">
            <UButton
              size="xs"
              color="primary"
              variant="outline"
              label="Manter Minha Versão"
              class="min-h-9"
              @click="handleResolveConflict(item.id, 'overwrite_server')"
            />
            <UButton
              size="xs"
              color="neutral"
              variant="outline"
              label="Usar Versão do Servidor"
              class="min-h-9"
              @click="handleResolveConflict(item.id, 'keep_server')"
            />
          </template>
          <UButton
            size="xs"
            color="error"
            variant="ghost"
            label="Descartar"
            class="min-h-9"
            @click="handleDiscard(item.id)"
          />
        </div>
      </li>
    </ul>
  </section>
</template>
