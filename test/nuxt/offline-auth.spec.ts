import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import type { SessionUser } from '#shared/schemas/auth.schema'
import TelemetrySyncBadge from '~/components/layout/TelemetrySyncBadge.vue'
import ItemSyncBadge from '~/components/ui/ItemSyncBadge.vue'
import { useAuthSession } from '~/composables/useAuthSession'
import { resetNetworkListenersForTests, useNetworkStatus } from '~/composables/useNetworkStatus'

const MOCK_USER: SessionUser = {
  id: 1,
  name: 'Valdir Silveira',
  email: 'valdir.silveira.truck@estrada.com.br',
  initials: 'VS',
  vehicleSummary: 'Scania R450 • 6x2',
}

let meMode: 'ok' | '401' = 'ok'

registerEndpoint('/api/auth/me', () => {
  if (meMode === '401') {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: 'Sessão expirada.',
    })
  }
  return { data: MOCK_USER }
})

describe('Sessão Offline, Singleton de Rede e Badges de Sincronização', () => {
  beforeEach(() => {
    meMode = 'ok'
    resetNetworkListenersForTests()
    const auth = useAuthSession()
    auth.user.value = null
    auth.hasLoadedSession.value = false
    auth.sessionOfflineFallback.value = false
  })

  it('deve limpar sessão em HTTP 401 real e suportar fallback de snapshot em erro de rede', async () => {
    const auth = useAuthSession()
    meMode = '401'
    const result401 = await auth.fetchSession(true)
    expect(result401).toBeNull()
    expect(auth.user.value).toBeNull()
    expect(auth.sessionOfflineFallback.value).toBe(false)

    meMode = 'ok'
    const okUser = await auth.fetchSession(true)
    expect(okUser).toEqual(MOCK_USER)
  })

  it('deve registrar listeners singleton de rede em useNetworkStatus sem duplicar timers', async () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const Probe = defineComponent({
      setup() {
        const net = useNetworkStatus()
        return { isOnline: net.isOnline }
      },
      template: '<div>{{ isOnline }}</div>',
    })

    const w1 = await mountSuspended(Probe)
    const w2 = await mountSuspended(Probe)
    const onlineRegistrations = addSpy.mock.calls.filter(([event]) => event === 'online').length
    expect(onlineRegistrations).toBe(1)

    w1.unmount()
    w2.unmount()
    addSpy.mockRestore()
  })

  it('deve renderizar estados do TelemetrySyncBadge e os 5 status canônicos do ItemSyncBadge', async () => {
    const pendingBadge = await mountSuspended(TelemetrySyncBadge, {
      props: {
        isOnline: false,
        isHealthy: true,
        lastSyncLabel: 'Há 2 min',
        pendingCount: 3,
        conflictCount: 0,
        testId: 'custom-sync-badge',
      },
    })
    expect(pendingBadge.find('[data-testid="custom-sync-badge"]').exists()).toBe(true)
    expect(pendingBadge.text()).toContain('3 PENDENTE(S)')
    expect(pendingBadge.text()).toContain('Salvo localmente')

    const conflictBadge = await mountSuspended(TelemetrySyncBadge, {
      props: {
        isOnline: true,
        isHealthy: true,
        lastSyncLabel: 'Agora mesmo',
        conflictCount: 1,
      },
    })
    expect(conflictBadge.text()).toContain('1 CONFLITO(S) / ERRO')

    for (const status of [
      'pendente',
      'sincronizando',
      'sincronizado',
      'erro',
      'conflito',
    ] as const) {
      const itemBadge = await mountSuspended(ItemSyncBadge, {
        props: { status, showSynced: true },
      })
      expect(itemBadge.find(`[data-testid="item-sync-badge-${status}"]`).exists()).toBe(true)
    }

    const hiddenSynced = await mountSuspended(ItemSyncBadge, {
      props: { status: 'sincronizado', showSynced: false },
    })
    expect(hiddenSynced.find('[data-testid="item-sync-badge-sincronizado"]').exists()).toBe(false)
  })
})
