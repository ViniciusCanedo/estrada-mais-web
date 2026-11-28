import { getCurrentInstance, onMounted, onUnmounted, ref, type ComputedRef, type Ref } from 'vue'
import { useAuthSession } from './useAuthSession'
import { useOfflineOutbox, type OfflineOutboxState } from './useOfflineOutbox'

const NETWORK_POLL_INTERVAL_MS = 60_000

export interface NetworkStatusState {
  isOnline: Ref<boolean>
  isSyncing: Ref<boolean>
  pendingCount: ComputedRef<number>
  errorCount: ComputedRef<number>
  conflictCount: ComputedRef<number>
  triggerSync: (reason?: 'online' | 'visibility' | 'interval' | 'manual') => Promise<void>
}

let activeListenerRefs = 0
let cleanupSingletonListeners: (() => void) | null = null

function createOnlineRef(): Ref<boolean> {
  if (typeof useState === 'function') {
    return useState<boolean>('estrada-telemetry-online', () => true)
  }
  return ref(true)
}

async function executeTriggerSync(
  isOnline: Ref<boolean>,
  outbox: OfflineOutboxState,
  auth: ReturnType<typeof useAuthSession>,
): Promise<void> {
  if (import.meta.client && typeof navigator !== 'undefined' && !navigator.onLine) {
    isOnline.value = false
    return
  }
  const driverId = auth.user.value?.id
  if (!driverId) {
    return
  }
  await outbox.drain(driverId, () => isOnline.value)
}

function registerSingletonListeners(
  isOnline: Ref<boolean>,
  outbox: OfflineOutboxState,
  auth: ReturnType<typeof useAuthSession>,
): void {
  if (cleanupSingletonListeners || typeof window === 'undefined') {
    return
  }
  if (typeof navigator !== 'undefined') {
    isOnline.value = navigator.onLine
  }
  const onOnline = (): void => {
    isOnline.value = true
    void auth.fetchSession(true).then(() => executeTriggerSync(isOnline, outbox, auth))
  }
  const onOffline = (): void => {
    isOnline.value = false
  }
  const onVisibility = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      if (typeof navigator !== 'undefined') {
        isOnline.value = navigator.onLine
      }
      if (isOnline.value) {
        void executeTriggerSync(isOnline, outbox, auth)
      }
    }
  }
  const intervalId = window.setInterval(() => {
    if (
      isOnline.value &&
      (typeof document === 'undefined' || document.visibilityState === 'visible')
    ) {
      void executeTriggerSync(isOnline, outbox, auth)
    }
  }, NETWORK_POLL_INTERVAL_MS)

  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility)
  }

  cleanupSingletonListeners = () => {
    window.removeEventListener('online', onOnline)
    window.removeEventListener('offline', onOffline)
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility)
    }
    window.clearInterval(intervalId)
  }
}

/**
 * Reseta o contador singleton de listeners exclusivamente em testes automatizados.
 */
export function resetNetworkListenersForTests(): void {
  cleanupSingletonListeners?.()
  cleanupSingletonListeners = null
  activeListenerRefs = 0
}

/**
 * Gerencia conectividade singleton no cliente e aciona drenagem da outbox ao voltar online.
 */
export function useNetworkStatus(): NetworkStatusState {
  const isOnline = createOnlineRef()
  const outbox = useOfflineOutbox()
  const auth = useAuthSession()

  if (getCurrentInstance()) {
    onMounted(() => {
      activeListenerRefs += 1
      registerSingletonListeners(isOnline, outbox, auth)
      const driverId = auth.user.value?.id
      if (driverId) {
        void outbox.loadForDriver(driverId)
      }
    })

    onUnmounted(() => {
      activeListenerRefs = Math.max(0, activeListenerRefs - 1)
      if (activeListenerRefs === 0) {
        cleanupSingletonListeners?.()
        cleanupSingletonListeners = null
      }
    })
  }

  return {
    isOnline,
    isSyncing: outbox.isSyncing,
    pendingCount: outbox.pendingCount,
    errorCount: outbox.errorCount,
    conflictCount: outbox.conflictCount,
    triggerSync: () => executeTriggerSync(isOnline, outbox, auth),
  }
}
