## Context

O layout atual (`app/layouts/default.vue`) acopla `AppSidebar` (`w-64`) e `AppTopBar` em `h-screen` sem ocultação responsiva, comprimindo o conteúdo em telas `< 1024px`. Além disso, `AppUnitInput` usa `text-sm` sem `min-h-12`, causando auto-zoom no iOS Safari e alvos de toque menores que `44px`. Não existe ainda um wrapper único para alternar `UDrawer` (bottom sheet `< 768px`) e `UModal` (`>= 768px`) sem erro de hidratação SSR.

## Goals / Non-Goals

**Goals:**

- Estabelecer breakpoints padrão Tailwind v4 (`base`, `sm`, `md`, `lg`, `xl`), tokens de elevação/sombras e utilitários de safe area (`pt-safe`, `pb-safe`, `px-safe`).
- Alternar o shell `default.vue` entre navegação mobile (`AppMobileTopBar` + `AppMobileBottomNav` em `lg:hidden`) e shell desktop (`AppSidebar` + `AppTopBar` em `hidden lg:flex`) exclusivamente via CSS para manter HTML idêntico no SSR e CSR.
- Criar `AppResponsiveOverlay.vue` com estado inicial determinístico no SSR (`isMobileViewport = false`) atualizado em `onMounted` via `matchMedia('(max-width: 767px)')`.
- Garantir ergonomia mobile (`min-h-11` / `min-h-12` e `text-base sm:text-sm`) em `AppUnitInput.vue` e `app/error.vue`.

**Non-Goals:**

- Persistência offline em IndexedDB, fila outbox e Service Worker (spec `02-offline-sincronizacao`).
- Refatoração das telas individuais (`/login`, `/trips`, `/expenses`, `/settings`, `/`, `/reports/print`).

## Decisions

1. **Alternância de shell por CSS (`lg:hidden` / `hidden lg:flex`) em vez de `v-if` com `window.innerWidth`:** evita _hydration mismatch_ no Nuxt 4 SSR. Para evitar conflito de `strict mode` no Playwright com seletores duplicados, `AppMobileTopBar` usa `data-testid` com prefixo `mobile-*` (`mobile-prev-month-btn`, `mobile-active-competence-label`, `mobile-next-month-btn`).
2. **`AppResponsiveOverlay.vue` com `matchMedia` apenas em `onMounted`:** como overlays só abrem por ação do usuário após hidratação, iniciar `isMobileViewport = ref(false)` no SSR garante segurança de hidratação e transição suave entre `UDrawer` (`direction="bottom"`) e `UModal`.
3. **Tokens em `@theme` e `@utility` em `app/assets/css/main.css`:** centraliza `--color-asphalt-elevated`, `--shadow-amber-glow`, `--shadow-blue-glow`, `--shadow-instrument` e `pt-safe`/`pb-safe`/`px-safe` para conformidade com `eslint-plugin-better-tailwindcss`.

## Risks / Trade-offs

- **Sobreposição de toasts com a `AppMobileBottomNav`:** mitigado configurando `toaster` em `app/app.vue` com deslocamento inferior/superior seguro (`bottom-20 lg:bottom-4` ou equivalente validado pelo `better-tailwindcss`).
- **Altura útil em paisagem ou teclado virtual aberto:** mitigado trocando `h-screen`/`min-h-screen` por `h-dvh`/`min-h-dvh`.
