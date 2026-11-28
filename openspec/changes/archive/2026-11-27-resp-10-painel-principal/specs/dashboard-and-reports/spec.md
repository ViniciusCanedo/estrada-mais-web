## ADDED Requirements

### Requirement: Painel principal responsivo, ações rápidas mobile e cache offline (RN-RESP-DASH-01)

O Painel Principal (`/`) SHALL exibir ações rápidas `+ Despesa` e `+ Viagem` (`min-h-11`) em `lg:hidden`, adaptar `HeroCostCard.vue`, `SecondaryStatsGrid.vue`, `CostTrendSvgChart.vue` e `RecentSectionCard.vue` para mobile sem overflow horizontal, renderizar listas compactas em `sm:hidden` nas tabelas recentes e persistir/restaurar o resumo mensal via `readCache` (`dashboard`) em `useDashboard.ts`.

#### Scenario: Consulta ao painel em mobile e offline

- **WHEN** o motorista abre `/` em viewport `375px` ou sem conexão após visita prévia
- **THEN** o hero card, KPIs, gráfico e listas recentes ajustam-se sem overflow horizontal e exibem o snapshot em cache da competência ativa
