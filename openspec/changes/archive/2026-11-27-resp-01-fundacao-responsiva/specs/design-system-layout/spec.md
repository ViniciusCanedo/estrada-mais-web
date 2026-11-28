## ADDED Requirements

### Requirement: Tokens de elevação, safe areas e meta tags mobile-first (RN-RESP-01)

O sistema SHALL configurar em `nuxt.config.ts` as meta tags `viewport` (`width=device-width, initial-scale=1, viewport-fit=cover`), `format-detection` (`telephone=no, date=no, email=no, address=no`) e `theme-color` (`#141416`); em `app/assets/css/main.css` MUST declarar `--color-asphalt-elevated: #242428`, `--shadow-amber-glow`, `--shadow-blue-glow`, `--shadow-instrument`, `@media (prefers-reduced-motion: reduce)` em `@utility radar-pulse` e os utilitários `@utility pt-safe`, `@utility pb-safe` e `@utility px-safe`; em `app/app.config.ts` MUST incluir `warning: 'amber'`; e `app/app.vue` / `app/error.vue` MUST utilizar `min-h-dvh`, com `app/error.vue` exibindo orientação quando `!navigator.onLine` no cliente e alvos de toque `min-h-11`.

#### Scenario: Tokens responsivos, safe areas e meta tags validados no build e lint

- **WHEN** `app/assets/css/main.css`, `nuxt.config.ts`, `app/app.config.ts`, `app/app.vue` e `app/error.vue` são validados pelo `eslint` (`better-tailwindcss`) e `nuxt build`
- **THEN** todos os tokens e utilitários (`pt-safe`, `pb-safe`, `px-safe`, `shadow-amber-glow`, `shadow-blue-glow`, `shadow-instrument`, `bg-asphalt-elevated`) são aceitos sem warnings e o HTML SSR inclui as meta tags configuradas

### Requirement: Shell de navegação responsivo mobile vs desktop hydration-safe (RN-RESP-02)

O layout `app/layouts/default.vue` SHALL alternar a navegação exclusivamente via classes CSS Tailwind sem depender de `window.innerWidth` no SSR: em `< 1024px` (`lg:hidden`) MUST exibir `AppMobileTopBar.vue` (monograma `E+`, título dinâmico da rota, atalho `SPEC` em `dev`, badge de sync clicável para `/settings#offline-sync`, acesso rápido a `/settings` e sub-barra de competência com `data-testid` `mobile-prev-month-btn`, `mobile-active-competence-label`, `mobile-next-month-btn`) e `AppMobileBottomNav.vue` (4 abas `Painel`, `Viagens`, `Despesas` com ativo em `text-expense-blue`, `Ajustes`, células `min-h-14` e `aria-current="page"`); em `>= 1024px` (`hidden lg:flex`) MUST preservar integralmente `AppSidebar.vue` e `AppTopBar.vue` com seus `data-testid` originais.

#### Scenario: Alternância responsiva do shell sem regressão desktop e sem conflito de testids

- **WHEN** `DefaultLayout` é renderizado em viewport mobile (`390×844`) vs desktop (`1280×800`)
- **THEN** em `390×844` `AppMobileTopBar` e `AppMobileBottomNav` ficam visíveis com 4 abas e `AppSidebar`/`AppTopBar` ocultos, enquanto em `1280×800` `AppSidebar` e `AppTopBar` ficam visíveis e `mobile-*` ocultos

### Requirement: Overlay responsivo AppResponsiveOverlay e ergonomia tátil de AppUnitInput (RN-RESP-03)

O componente `app/components/layout/AppResponsiveOverlay.vue` SHALL iniciar `isMobileViewport = false` no SSR e atualizar via `window.matchMedia('(max-width: 767px)')` em `onMounted`, renderizando `UDrawer` (`direction="bottom"`, `max-h-[94dvh]`) abaixo de `768px` e `UModal` em `>= 768px` com slots `#header-icon`, `#default` e `#footer`. O componente `app/components/ui/AppUnitInput.vue` MUST aplicar altura mínima `min-h-12 sm:min-h-10`, fonte `text-base sm:text-sm` (prevenindo auto-zoom no iOS Safari) e `shrink-0 whitespace-nowrap` em prefixo/sufixo.

#### Scenario: Abertura de AppResponsiveOverlay em mobile vs desktop e ergonomia do AppUnitInput

- **WHEN** `AppResponsiveOverlay` abre com `matchMedia` correspondendo a `< 768px` vs `>= 768px`, e `AppUnitInput` é montado
- **THEN** `AppResponsiveOverlay` renderiza `UDrawer` em mobile e `UModal` em desktop sem erros de hidratação, e `AppUnitInput` aplica `min-h-12` e `text-base sm:text-sm` no `<input>`
