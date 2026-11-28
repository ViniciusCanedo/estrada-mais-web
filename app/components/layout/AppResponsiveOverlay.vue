<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

type OverlayTone = 'amber' | 'expense' | 'danger'
type DesktopModalSize = 'md' | 'xl' | '2xl'

const open = defineModel<boolean>('open', { default: false })

const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    tone?: OverlayTone
    desktopSize?: DesktopModalSize
    portal?: boolean
  }>(),
  {
    description: '',
    tone: 'amber',
    desktopSize: 'xl',
    portal: true,
  },
)

const isMobileViewport = ref(false)
let mediaQuery: MediaQueryList | null = null

function updateViewportMatch(matches: boolean): void {
  isMobileViewport.value = matches
}

function handleMediaChange(event: MediaQueryListEvent): void {
  updateViewportMatch(event.matches)
}

onMounted(() => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return
  }
  mediaQuery = window.matchMedia('(max-width: 767px)')
  updateViewportMatch(mediaQuery.matches)
  mediaQuery.addEventListener('change', handleMediaChange)
})

onUnmounted(() => {
  mediaQuery?.removeEventListener('change', handleMediaChange)
})

const TONE_BORDER_CLASS: Record<OverlayTone, string> = {
  amber: 'border-amber-default/70',
  expense: 'border-expense-blue/70',
  danger: 'border-highway-red/60',
}

const DESKTOP_SIZE_CLASS: Record<DesktopModalSize, string> = {
  md: 'max-w-md',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
}

const modalUi = computed(() => ({
  overlay: 'bg-black/80 backdrop-blur-xs',
  content: `border-2 ${TONE_BORDER_CLASS[props.tone]} bg-asphalt-surface ${DESKTOP_SIZE_CLASS[props.desktopSize]} divide-y divide-asphalt-border`,
  header: 'bg-asphalt-bg px-6 py-4',
  title: 'font-display text-lg font-bold tracking-wide text-white uppercase',
  description: 'font-mono text-xs text-highway-muted',
  body: 'p-6',
  footer: 'justify-end gap-3 px-6 py-4',
}))

const drawerUi = computed(() => ({
  overlay: 'bg-black/80 backdrop-blur-xs',
  content: `border-t-2 ${TONE_BORDER_CLASS[props.tone]} bg-asphalt-surface max-h-[94dvh] rounded-t-xl`,
  container: 'flex h-full w-full flex-col gap-0 overflow-hidden p-0',
  header:
    'flex shrink-0 items-center justify-between gap-2 border-b border-asphalt-border bg-asphalt-bg px-4 py-3',
  title: 'font-display text-base font-bold tracking-wide text-white uppercase',
  description: 'font-mono text-xs text-highway-muted',
  body: 'flex-1 overflow-y-auto px-4 py-4',
  footer: 'pb-safe shrink-0 border-t border-asphalt-border bg-asphalt-bg px-4 pt-3 pb-3',
}))
</script>

<template>
  <UDrawer
    v-if="isMobileViewport"
    v-model:open="open"
    direction="bottom"
    :inset="false"
    :portal="portal"
    :title="title"
    v-bind="description ? { description } : {}"
    :ui="drawerUi"
  >
    <template v-if="$slots['header-icon']" #actions>
      <slot name="header-icon" />
    </template>

    <template #body>
      <slot />
    </template>

    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </UDrawer>

  <UModal
    v-else
    v-model:open="open"
    :title="title"
    v-bind="description ? { description } : {}"
    :portal="portal"
    :ui="modalUi"
  >
    <template #body>
      <slot />
    </template>

    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </UModal>
</template>
