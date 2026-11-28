## Why

O Estrada+ já possui o shell desktop Night Highway funcional, mas precisa de uma fundação responsiva mobile-first para motoristas em smartphone (`320px–767px`) e tablet (`768px–1023px`) sem quebrar o layout desktop (`>= 1024px`) nem gerar erros de hidratação SSR. Sem tokens de elevação/sombras, utilitários de safe area, navegação mobile (`AppMobileTopBar` e `AppMobileBottomNav`), overlay adaptativo (`AppResponsiveOverlay`) e ergonomia tátil (`>= 44px` e `16px` anti-zoom iOS), as telas subsequentes não conseguem entregar paridade com o protótipo móvel.

## What Changes

- Configurar meta tags de viewport (`viewport-fit=cover`), `format-detection` (iOS Safari) e `theme-color` em `nuxt.config.ts`.
- Estender `app/assets/css/main.css` com `--color-asphalt-elevated`, `--shadow-amber-glow`, `--shadow-blue-glow`, `--shadow-instrument`, `@media (prefers-reduced-motion: reduce)` em `radar-pulse`, e utilitários `@utility pt-safe`, `pb-safe`, `px-safe`.
- Adicionar cor semântica `warning: 'amber'` em `app/app.config.ts`, atualizar `app/app.vue` para `min-h-dvh` + toaster posicionado acima da bottom nav mobile, e tornar `app/error.vue` responsivo com orientação offline.
- Adaptar `AppSidebar.vue` (`hidden lg:flex`) e `AppTopBar.vue` (`hidden lg:flex`, `shadow-amber-glow`) preservando todos os `data-testid` desktop.
- Criar `AppMobileTopBar.vue`, `AppMobileBottomNav.vue` (4 abas + badges + safe areas) e `AppResponsiveOverlay.vue` (`UDrawer` bottom sheet `< md` / `UModal` `>= md`, hydration-safe) integrados em `app/layouts/default.vue`.
- Adaptar `AppUnitInput.vue` para alvos de toque `min-h-12 sm:min-h-10`, fonte `text-base sm:text-sm` anti-zoom iOS e prefixo/sufixo `shrink-0 whitespace-nowrap`.
- **Non-Goals:** Não inclui IndexedDB/outbox offline (`02-offline-sincronizacao`), adaptação das telas individuais (`03`–`11`), nem remoção de biometria.

## Capabilities

### New Capabilities

<!-- Nenhuma nova capacidade isolada; requisitos transversais estendem design-system-layout -->

### Modified Capabilities

- `design-system-layout`: Adicionar requisitos normativos de fundação responsiva (tokens de elevação/sombras, safe areas, meta tags iOS, shell mobile `< 1024px` com `AppMobileTopBar` e `AppMobileBottomNav`, `AppResponsiveOverlay` `< md`/`>= md` hydration-safe, ergonomia tátil `>= 44px` e `text-base sm:text-sm` em `AppUnitInput`).

## Impact

- Configuração e estilos: `nuxt.config.ts`, `app/app.config.ts`, `app/app.vue`, `app/error.vue`, `app/assets/css/main.css`.
- Layout e componentes: `app/layouts/default.vue`, `app/components/layout/AppSidebar.vue`, `AppTopBar.vue`, `AppMobileTopBar.vue`, `AppMobileBottomNav.vue`, `AppResponsiveOverlay.vue`, `app/components/ui/AppUnitInput.vue`.
- Testes: `test/nuxt/layout.spec.ts` e `test/e2e/navigation.spec.ts`.
