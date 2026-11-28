import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AppMobileBottomNav from '~/components/layout/AppMobileBottomNav.vue'
import AppMobileTopBar from '~/components/layout/AppMobileTopBar.vue'
import AppResponsiveOverlay from '~/components/layout/AppResponsiveOverlay.vue'
import AppUnitInput from '~/components/ui/AppUnitInput.vue'
import { useCompetencePeriod } from '~/composables/useCompetencePeriod'
import ErrorPage from '~/error.vue'

describe('Fundação Responsiva (AppMobileTopBar, AppMobileBottomNav, AppResponsiveOverlay, AppUnitInput, error.vue)', () => {
  beforeEach(() => {
    useCompetencePeriod().setMonth('2026-09')
  })

  it('deve renderizar AppMobileTopBar e AppMobileBottomNav com badges e troca de competência', async () => {
    const topBarWrapper = await mountSuspended(AppMobileTopBar, {
      props: {
        isOnline: false,
        isHealthy: true,
        pendingCount: 2,
        conflictCount: 0,
        isDev: true,
      },
    })
    expect(topBarWrapper.find('[data-testid="mobile-top-bar"]').exists()).toBe(true)
    expect(topBarWrapper.find('[data-testid="mobile-sync-status-btn"]').text()).toContain(
      '2 PENDENTE',
    )
    expect(topBarWrapper.find('[data-testid="mobile-nav-design-system"]').exists()).toBe(true)

    await topBarWrapper.find('[data-testid="mobile-next-month-btn"]').trigger('click')
    expect(topBarWrapper.find('[data-testid="mobile-active-competence-label"]').text()).toBe(
      'OUTUBRO 2026',
    )

    const bottomNavWrapper = await mountSuspended(AppMobileBottomNav, {
      props: {
        tripsCount: 7,
        expensesCount: 12,
        pendingCount: 1,
        conflictCount: 0,
      },
    })
    expect(bottomNavWrapper.find('[data-testid="mobile-bottom-nav"]').exists()).toBe(true)
    expect(bottomNavWrapper.find('[data-testid="mobile-nav-trips"]').text()).toContain('7')
    expect(bottomNavWrapper.find('[data-testid="mobile-nav-expenses"]').text()).toContain('12')
  })

  it('deve alternar AppResponsiveOverlay entre UDrawer mobile e UModal desktop sem erro de hidratação', async () => {
    const originalMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('767px'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    try {
      const mobileOverlay = await mountSuspended(AppResponsiveOverlay, {
        props: {
          open: true,
          title: 'Overlay Mobile',
          portal: false,
          tone: 'amber',
        },
        slots: {
          default: () => 'Corpo do overlay',
          footer: () => 'Rodapé do overlay',
        },
      })
      await flushPromises()
      expect(mobileOverlay.text()).toContain('Overlay Mobile')
      expect(mobileOverlay.text()).toContain('Corpo do overlay')
      mobileOverlay.unmount()
    } finally {
      window.matchMedia = originalMatchMedia
    }

    const desktopOverlay = await mountSuspended(AppResponsiveOverlay, {
      props: {
        open: true,
        title: 'Overlay Desktop',
        portal: false,
        tone: 'expense',
        desktopSize: '2xl',
      },
      slots: {
        default: () => 'Conteúdo desktop',
      },
    })
    await flushPromises()
    expect(desktopOverlay.text()).toContain('Overlay Desktop')
    expect(desktopOverlay.text()).toContain('Conteúdo desktop')
    desktopOverlay.unmount()
  })

  it('deve aplicar classes anti-zoom e alvos táteis em AppUnitInput e error.vue', async () => {
    const unitInputWrapper = await mountSuspended(AppUnitInput, {
      props: {
        label: 'Valor Teste',
        prefix: 'R$',
        modelValue: '100',
      },
    })
    const unitInput = unitInputWrapper.find('input')
    expect(unitInput.classes()).toContain('text-base')
    expect(unitInput.classes()).toContain('sm:text-sm')

    const errorWrapper = await mountSuspended(ErrorPage, {
      props: {
        error: { status: 404, message: 'Rota não encontrada.' } as never,
      },
    })
    expect(errorWrapper.text()).toContain('Erro 404')
    expect(errorWrapper.text()).toContain('Rota não encontrada.')
  })
})
