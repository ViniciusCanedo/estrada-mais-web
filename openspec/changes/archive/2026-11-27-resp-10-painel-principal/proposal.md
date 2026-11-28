# Proposal: Painel Principal Responsivo e Offline-First (Spec 10)

## Why

O Painel Principal (`/`) precisa adaptar KPIs, gráfico SVG, ações rápidas mobile e tabelas recentes para viewports `375px` sem overflow horizontal, além de suportar fallback offline via IndexedDB (`readCache` `'dashboard'`).

## What Changes

- `app/composables/useDashboard.ts`: persistência de `readCache` (`dashboard`) por competência mensal e fallback offline.
- `app/pages/index.vue`: barra de ações rápidas mobile (`lg:hidden`) para `+ Despesa` e `+ Viagem` e botões `min-h-11` no estado vazio.
- `HeroCostCard.vue`, `SecondaryStatsGrid.vue`, `CostTrendSvgChart.vue`, `RecentSectionCard.vue`: tipografia, padding e alturas responsivas.
- `RecentTripsTableCard.vue` & `RecentExpensesTableCard.vue`: lista compacta em `< sm` (`sm:hidden`) + tabela desktop (`hidden sm:table`).
