<script setup lang="ts">
import { computed } from 'vue'

interface BottomNavTab {
  to: string
  label: string
  icon: string
  testId: string
  activeClass: string
  badgeCount?: number
  showDot?: boolean
}

const props = withDefaults(
  defineProps<{
    tripsCount: number
    expensesCount: number
    pendingCount?: number
    conflictCount?: number
  }>(),
  {
    pendingCount: 0,
    conflictCount: 0,
  },
)

const route = useRoute()
const hasAttention = computed(() => props.pendingCount + props.conflictCount > 0)

const tabs = computed<BottomNavTab[]>(() => [
  {
    to: '/',
    label: 'Painel',
    icon: 'i-lucide-home',
    testId: 'mobile-nav-dashboard',
    activeClass: 'text-amber-default',
  },
  {
    to: '/trips',
    label: 'Viagens',
    icon: 'i-lucide-map',
    testId: 'mobile-nav-trips',
    activeClass: 'text-amber-default',
    badgeCount: props.tripsCount,
  },
  {
    to: '/expenses',
    label: 'Despesas',
    icon: 'i-lucide-receipt',
    testId: 'mobile-nav-expenses',
    activeClass: 'text-expense-blue',
    badgeCount: props.expensesCount,
  },
  {
    to: '/settings',
    label: 'Ajustes',
    icon: 'i-lucide-settings',
    testId: 'mobile-nav-settings',
    activeClass: 'text-amber-default',
    showDot: hasAttention.value,
  },
])

function isActiveRoute(path: string): boolean {
  return route.path === path
}
</script>

<template>
  <nav
    aria-label="Navegação inferior"
    data-testid="mobile-bottom-nav"
    class="z-30 shrink-0 border-t border-asphalt-border bg-asphalt-bg px-2 pt-1.5 pb-safe lg:hidden"
  >
    <div class="grid grid-cols-4">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        :data-testid="tab.testId"
        :aria-current="isActiveRoute(tab.to) ? 'page' : undefined"
        class="flex min-h-14 flex-col items-center justify-center gap-1 rounded-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
        :class="
          isActiveRoute(tab.to) ? tab.activeClass : 'text-highway-muted hover:text-highway-fg'
        "
      >
        <span class="relative inline-flex items-center justify-center">
          <UIcon :name="tab.icon" class="size-5" />
          <span
            v-if="tab.badgeCount !== undefined && tab.badgeCount > 0"
            class="absolute -top-1.5 -right-3 rounded-full border border-asphalt-border bg-asphalt-surface px-1 font-mono text-[9px] leading-tight font-bold text-white"
          >
            {{ tab.badgeCount }}
          </span>
          <span
            v-else-if="tab.showDot"
            aria-label="Pendências de sincronização"
            class="absolute -top-1 -right-1.5 size-2 rounded-full bg-amber-default"
          />
        </span>
        <span class="font-mono text-[10px] font-semibold tracking-tight">
          {{ tab.label }}
        </span>
      </NuxtLink>
    </div>
  </nav>
</template>
