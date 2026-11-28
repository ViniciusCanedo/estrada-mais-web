## 1. Tokens, Meta Tags, Config e Root Shell

- [x] 1.1 Adicionar meta tags `viewport` (`viewport-fit=cover`), `format-detection` e `theme-color` em `nuxt.config.ts`
- [x] 1.2 Estender `app/assets/css/main.css` com `--color-asphalt-elevated`, `--shadow-amber-glow`, `--shadow-blue-glow`, `--shadow-instrument`, `@media (prefers-reduced-motion: reduce)` em `radar-pulse`, e `@utility pt-safe`, `pb-safe`, `px-safe`
- [x] 1.3 Adicionar `warning: 'amber'` em `app/app.config.ts` e adaptar `app/app.vue` (`min-h-dvh` e `toaster` acima da barra inferior mobile) e `app/error.vue` (`min-h-dvh`, responsivo, orientação offline)

## 2. Componentes de Navegação e Overlay Responsivo

- [x] 2.1 Adaptar `AppSidebar.vue` e `AppTopBar.vue` com `hidden lg:flex` e `shadow-amber-glow` preservando 100% dos `data-testid` desktop
- [x] 2.2 Criar `app/components/layout/AppMobileTopBar.vue` (`lg:hidden`) com monograma `E+`, título dinâmico, atalho `SPEC` em `dev`, status de sync, link para `/settings` e seletor mensal `mobile-*`
- [x] 2.3 Criar `app/components/layout/AppMobileBottomNav.vue` (`lg:hidden`) com 4 abas (`Painel`, `Viagens`, `Despesas` em `text-expense-blue`, `Ajustes`), badges e safe area inferior (`pb-safe`)
- [x] 2.4 Criar `app/components/layout/AppResponsiveOverlay.vue` (hydration-safe, `UDrawer` `< md` / `UModal` `>= md`) e integrar o shell completo em `app/layouts/default.vue` (`h-dvh`, `pb-24 lg:p-8`)
- [x] 2.5 Adaptar `app/components/ui/AppUnitInput.vue` com `min-h-12 sm:min-h-10`, `text-base sm:text-sm` e `shrink-0 whitespace-nowrap` em prefixo/sufixo

## 3. Testes e Quality Gate

- [x] 3.1 Expandir `test/nuxt/layout.spec.ts` cobrindo `AppMobileTopBar`, `AppMobileBottomNav`, `AppResponsiveOverlay`, `AppUnitInput` e `app/error.vue`
- [x] 3.2 Expandir `test/e2e/navigation.spec.ts` cobrindo viewport mobile (`390×844` e `320×568`) sem overflow horizontal, além da suíte desktop (`1280×800`)
- [x] 3.3 Executar `npm run quality` e garantir saída 100% verde
