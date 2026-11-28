# 10 — Especificação Técnica: Painel Principal (`index.vue`)

> **Dona de:** `app/pages/index.vue`, `app/composables/useDashboard.ts` _(escopo `useDashboard`)_, `app/utils/dashboard.ts`, `app/utils/dashboard-chart.ts` _(novo)_, `app/utils/dashboard-offline.ts` _(novo)_, `HeroCostCard.vue`, `SecondaryStatsGrid.vue`, `CostTrendSvgChart.vue`, `RecentSectionCard.vue`, `RecentTripsTableCard.vue`, `RecentExpensesTableCard.vue`, `DashboardMobileQuickActions.vue` _(novo)_.
> **Referências de dependência:** [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md) (shell, tokens e safe areas), [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) (IndexedDB `readCache`, Outbox, rede e sessão offline), [`07-viagens.md`](./07-viagens.md) e [`08-despesas.md`](./08-despesas.md) (overlays acionados pelos CTAs rápidos), [`09-configuracoes.md`](./09-configuracoes.md) (`OfflineSyncCard.vue`), [`11-relatorio-impressao.md`](./11-relatorio-impressao.md) (consumo de `usePrintReport`).
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (`L650–794` — Tela 4: _Dashboard / Monthly Report_)
> **Referência Desktop:** [estrada-desktop.html](../../estrada-desktop.html) (`L308–733`) e implementação atual em `app/pages/index.vue`.

---

## 1. Visão Geral (Protótipo `L650–794` × Página Nuxt `/`)

A página [app/pages/index.vue](../../app/pages/index.vue) consolida os indicadores operacionais e financeiros da competência mensal selecionada (`selectedMonth`) e atua como tela inicial do motorista após autenticação.

### 1.1 Mapeamento Protótipo × Sistema Atual

| Bloco no Protótipo (`estrada-plus-prototype.html`)                 |   Faixa    | Destino no Sistema Nuxt (`app/`)                                                     | Decisão Arquitetural                                                                                     |
| :----------------------------------------------------------------- | :--------: | :----------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| App Top Header (`E+`, `Estrada+`, sync badge, atalho ajustes)      | `L666–677` | `AppMobileTopBar.vue` (`lg:hidden`) / `AppTopBar.vue` (`hidden lg:flex`)             | Delegado ao shell global (`01-fundacao-responsiva`).                                                     |
| Month Selector Bar (`Julho 2026`, setas `←` `→`)                   | `L680–687` | `AppMobileTopBar.vue` / `AppTopBar.vue` (`useCompetencePeriod`)                      | Delegado ao shell global (`01`), sem duplicar seletor na página.                                         |
| Hero Stat: Custo Médio por KM (`hero-cost-km`) + `road-divider`    | `L690–714` | `HeroCostCard.vue` + `AppRoadDivider.vue`                                            | Adaptado de `320px` a `>= 1280px`; preservado 100% no desktop.                                           |
| Grid secundário (7 cards no protótipo)                             | `L717–773` | `SecondaryStatsGrid.vue` (**8 KPIs atuais**)                                         | Preserva os 8 KPIs reais do sistema (`km-driven` até `net-margin`), adaptados para `< md` sem overflow.  |
| CTAs inferiores empilhados (`+ Lançar Viagem`, `+ Lançar Despesa`) | `L777–787` | `DashboardMobileQuickActions.vue` _(novo, `md:hidden`)_                              | Aciona `useGlobalModals().openTripModal()` / `openExpenseModal()` (overlays de `07` e `08`).             |
| Bottom Tab Navigation (`getBottomNav('dashboard')`)                |   `L790`   | `AppMobileBottomNav.vue` (`lg:hidden`)                                               | Delegado ao shell global (`01-fundacao-responsiva`).                                                     |
| _Ausente no protótipo mobile_                                      |     —      | `CostTrendSvgChart.vue` + `RecentTripsTableCard.vue` + `RecentExpensesTableCard.vue` | **Ocultos em `< md`** (`hidden md:block` / `hidden md:grid`) e **preservados em `>= md`** sem regressão. |

### 1.2 Decisão Aprovada: Dashboard Enxuto em `< md` vs Completo em `>= md`

- **Smartphones (`< 768px`, `base` e `sm`):** foca em leitura rápida de cabine e ação imediata com o polegar — exibe **Banner de status offline/pendência (quando aplicável) → `HeroCostCard` → `SecondaryStatsGrid` (8 KPIs) → card de estado vazio (se aplicável) → `DashboardMobileQuickActions`**.
- **Tablets e Desktop (`>= 768px`, `md`, `lg`, `xl`):** exibe integralmente **Banner de status offline/pendência (quando aplicável) → `HeroCostCard` + `SecondaryStatsGrid` → card de estado vazio (se aplicável) → `CostTrendSvgChart` (6 meses) → `dashboard-tables` (`RecentTripsTableCard` + `RecentExpensesTableCard`)**.
- **Hidratação SSR/CSR:** a alternância entre `< md` e `>= md` usa exclusivamente classes CSS responsivas (`md:hidden`, `hidden md:block`, `hidden md:grid`), garantindo DOM idêntico entre servidor e cliente sem depender de `window.innerWidth` durante SSR (`01-fundacao-responsiva`).

---

## 2. Estado Atual × Alvo (Tabela de Gaps)

| Artefato                                         | Estado Atual                                                                                                                                                   |       Situação        | Alvo na Entrega                                                                                                                                                                                                                                                                                                |
| :----------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/pages/index.vue` (`139` linhas)             | Grid de `gap-6`, sem ações rápidas mobile, sem banner de cache/outbox, gráfico e tabelas renderizam apertados no mobile                                        |      **Adaptar**      | `space-y-4 sm:space-y-6` e `gap-4 sm:gap-6`; adicionar `dashboard-offline-banner`; renderizar `<DashboardMobileQuickActions />` (`md:hidden`); ocultar `CostTrendSvgChart` (`hidden md:block`) e `dashboard-tables` (`hidden md:grid`); ocultar botões duplicados do empty state em `< md` (`hidden md:flex`). |
| `HeroCostCard.vue` (`128` linhas)                | `p-6`, `my-6`, `text-5xl` fixo, rótulos de proporção sem `flex-wrap`, sem `min-w-0`                                                                            |      **Adaptar**      | `min-w-0 p-4 sm:p-6`, `my-4 sm:my-6`, `text-3xl min-[380px]:text-4xl sm:text-5xl`, `flex-wrap` no topo e nos rótulos de proporção para `320px–375px`, mantendo layout `>= sm` e `data-testid` intactos.                                                                                                        |
| `SecondaryStatsGrid.vue` (`49` linhas)           | `grid-cols-2` fixo e `text-2xl` fixo estouram `320px–375px`; sem `min-w-0` para `truncate` nos cards de oficina/borracharia                                    |      **Adaptar**      | `grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-4`, `gap-3 sm:gap-4`, `<article>` com `min-w-0 p-3.5 sm:p-4`, valor `text-lg sm:text-xl xl:text-2xl`, `flex-wrap` no topo (`title` + `topBadge`) e `min-w-0` no footer truncado.                                                                             |
| `DashboardMobileQuickActions.vue` (`0` linhas)   | Não existe; botões de ação rápida ficam só na `AppTopBar` (`hidden lg:flex`)                                                                                   |       **Criar**       | Novo SFC (`md:hidden`) com dois botões empilhados `h-12` estilo `L777–787`: `+ Lançar Viagem` (primário âmbar) e `+ Lançar Despesa` (secundário azul), acionando `useGlobalModals()`.                                                                                                                          |
| `CostTrendSvgChart.vue` (`163` linhas)           | `preserveAspectRatio="none"` distorce círculos e tipografia SVG em `md` (`768px`); importa de `~/utils/dashboard`                                              |      **Adaptar**      | Remover `preserveAspectRatio="none"`, envolver `<svg>` em `overflow-x-auto` com largura mínima proporcional ao `viewBox="0 0 900 200"`, importar de `~/utils/dashboard-chart`.                                                                                                                                 |
| `app/utils/dashboard.ts` (`330` linhas físicas)  | Acima de `300` linhas físicas (tangenciando o teto da §4.1 ao receber qualquer alteração)                                                                      | **Adaptar / Extrair** | Extrair tipos e `buildCostTrendChartGeometry` para `app/utils/dashboard-chart.ts`, reduzindo `app/utils/dashboard.ts` para `~215` linhas (`<= 300`).                                                                                                                                                           |
| `app/utils/dashboard-chart.ts` (`0` linhas)      | Geometria do gráfico misturada em `dashboard.ts`                                                                                                               | **Criar (Extração)**  | Concentra `ChartGridTick`, `ChartBarPointGeometry`, `CostTrendChartGeometry` e `buildCostTrendChartGeometry`.                                                                                                                                                                                                  |
| `RecentSectionCard.vue` (`57` linhas)            | Sem `min-w-0` no card/título, sem `shrink-0` no dot e sem `shrink-0 whitespace-nowrap` em "Ver todas"                                                          |      **Adaptar**      | Adicionar `min-w-0` na `<section>` e no container do título, `shrink-0` no dot, `truncate` no `<h3>` e `shrink-0 whitespace-nowrap` no `<NuxtLink>`.                                                                                                                                                           |
| `RecentTripsTableCard.vue` (`67` linhas)         | Células sem espaçamento horizontal (`pr-3`) e sem `whitespace-nowrap` comprimem dados em `md`/`lg`                                                             |      **Adaptar**      | `pr-3 whitespace-nowrap` em `<th>`/`<td>` (`last:pr-0`), `max-w-44 truncate` na rota e suporte opcional a `ItemSyncBadge` para itens locais pendentes.                                                                                                                                                         |
| `RecentExpensesTableCard.vue` (`75` linhas)      | Células sem `pr-3 whitespace-nowrap`; badge de recibo pode quebrar linha                                                                                       |      **Adaptar**      | `pr-3 whitespace-nowrap` em `<th>`/`<td>` (`last:pr-0`), `inline-block whitespace-nowrap` nos badges e suporte opcional a `ItemSyncBadge` para itens locais pendentes.                                                                                                                                         |
| `app/composables/useDashboard.ts` (`141` linhas) | `consumeDirtyCacheFlag` / `invalidateDashboardCache` apagam `nuxtData` via `clearNuxtData` mesmo offline; sem fallback para `readCache` nem projeção da outbox |      **Adaptar**      | Proteger `clearNuxtData` quando `!isOnline.value`, hidratar/gravar `readCache` (`driver:${driverId}:dashboard:${selectedMonth}`), aplicar overlay otimista da outbox e expor flags de estado offline/pendência.                                                                                                |
| `app/utils/dashboard-offline.ts` (`0` linhas)    | Não existe cálculo de overlay local para o painel                                                                                                              |       **Criar**       | Função pura `applyDashboardOfflineOverlay` + helpers inteiros (`toCents`/`toDeciliters`) para atualizar Hero, 8 KPIs, `trendSixMonths` e listas recentes sem importar `server/`.                                                                                                                               |
| `shared/schemas/report.schema.ts` (`124` linhas) | Contrato consolidado do painel e tendência                                                                                                                     |     **Preservar**     | Nenhuma alteração de contrato de domínio; usa `DashboardFullPayload` e tipos `OutboxItem` (`02`).                                                                                                                                                                                                              |

---

## 3. Comportamento por Breakpoint (`base`, `sm`, `md`, `lg`, `xl`)

| Breakpoint                    | Largura                        | Shell & Seletor Mensal (`01`)                                          | Estrutura da Página `/`                                                                                                                                                                                                                                     | Visibilidade & Densidade                                                                                                                |
| :---------------------------- | :----------------------------- | :--------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------- |
| **`base` (estreito)**         | `320px–379px`                  | `AppMobileTopBar` + `AppMobileBottomNav`                               | 1 coluna: Banner offline (se ativo) → `HeroCostCard` (`p-4`, `text-3xl`) → `SecondaryStatsGrid` **`1` coluna** (`grid-cols-1`, `text-lg`) → `DashboardMobileQuickActions` (`h-12` empilhados).                                                              | Gráfico SVG e tabelas ocultos (`hidden md:block` / `hidden md:grid`). Zero overflow horizontal mesmo com moedas altas (`R$ 37.346,00`). |
| **`base` (padrão protótipo)** | `380px–639px` (ref. `390×844`) | `AppMobileTopBar` + `AppMobileBottomNav`                               | 1 coluna externa: `HeroCostCard` (`p-4`, `text-4xl`) → `SecondaryStatsGrid` **`2` colunas** (`min-[380px]:grid-cols-2`, 4 linhas × 2 cards, `text-lg`) → `DashboardMobileQuickActions`.                                                                     | Reproduz fielmente a proporção da Tela 4 do protótipo (`390×844`) preservando os 8 KPIs reais do sistema.                               |
| **`sm`**                      | `640px–767px`                  | `AppMobileTopBar` + `AppMobileBottomNav`                               | `HeroCostCard` (`p-6`, `text-5xl`) → `SecondaryStatsGrid` `2` colunas (`gap-4`, `text-xl`) → `DashboardMobileQuickActions`.                                                                                                                                 | Gráfico SVG e tabelas permanecem ocultos até `767px` (`md:hidden` nos CTAs mobile).                                                     |
| **`md`**                      | `768px–1023px`                 | `AppMobileTopBar` + `AppMobileBottomNav` _(ver ponto em aberto §11.1)_ | `HeroCostCard` (`col-span-12`) → `SecondaryStatsGrid` **`4` colunas** (`md:grid-cols-4`, 2×4, `text-xl`) → **`CostTrendSvgChart`** (`md:block`, scroll horizontal seguro se `< 720px` útil) → **`dashboard-tables`** empilhadas (`md:grid md:grid-cols-1`). | `DashboardMobileQuickActions` oculta-se (`md:hidden`); CTAs do `dashboard-empty-state` tornam-se visíveis (`hidden md:flex`).           |
| **`lg`**                      | `1024px–1279px`                | `AppSidebar` (`w-64`) + `AppTopBar` (`hidden lg:flex`)                 | **Topo 12 colunas (`lg:grid-cols-12`)**: `HeroCostCard` (`lg:col-span-4`) + `SecondaryStatsGrid` (`lg:col-span-8`, `4` cols, `text-xl`) → `CostTrendSvgChart` largura cheia → `dashboard-tables` lado a lado (`lg:grid-cols-2`).                            | Layout desktop original preservado integralmente. `RecentSectionCard` com `min-w-0` impede que tabelas comprimam `50%` da largura.      |
| **`xl`**                      | `>= 1280px` (ref. `1280×800`)  | `AppSidebar` (`w-64`) + `AppTopBar`                                    | Mesmo grid `4 + 8` colunas no topo (`SecondaryStatsGrid` com `xl:text-2xl`), gráfico SVG proporcional em `viewBox 900×200`, 2 tabelas lado a lado com respiro amplo.                                                                                        | **Zero regressão** visual ou de `data-testid` frente à suíte desktop existente.                                                         |

```text
< md (320px–767px)                         >= md / lg (>= 1024px)
┌──────────────────────────────────┐       ┌────────────────┬───────────────────────────┐
│ [Banner Offline / Sync se ativo] │       │ HeroCostCard   │ SecondaryStatsGrid        │
├──────────────────────────────────┤       │ (lg:col-span-4)│ (lg:col-span-8, 4×2 KPIs) │
│ HeroCostCard (p-4, text-3xl/4xl) │       ├────────────────┴───────────────────────────┤
├──────────────────────────────────┤       │ CostTrendSvgChart (Últimos 6 Meses)         │
│ SecondaryStatsGrid               │       ├─────────────────────┬─────────────────────┤
│  • 320–379px: 1 col (8×1)        │       │ RecentTripsTableCard│ RecentExpensesTable │
│  • 380–767px: 2 cols (2×4)       │       └─────────────────────┴─────────────────────┘
├──────────────────────────────────┤
│ DashboardMobileQuickActions      │
│  [ + Lançar Viagem  (h-12 âmbar) ]
│  [ + Lançar Despesa (h-12 azul)  ]
└──────────────────────────────────┘
```

---

## 4. Componentes (Regra do Dono Único)

### 4.1 `app/pages/index.vue` _(Dona: esta spec)_

- **Responsabilidade:** Orquestrar estados do painel, banner offline/pendência, grid `HeroCostCard` + `SecondaryStatsGrid`, card de mês vazio, CTAs mobile (`DashboardMobileQuickActions`), gráfico SVG (`>= md`) e tabelas recentes (`>= md`).
- **Diretrizes Tailwind / ESLint (`better-tailwindcss`):**
  - Para evitar conflito `hidden` + `grid` no mesmo breakpoint (`better-tailwindcss/no-conflicting-classes`), declarar `class="hidden gap-6 md:grid md:grid-cols-1 lg:grid-cols-2"` no container `data-testid="dashboard-tables"` (sem `grid` sem prefixo ao lado de `hidden`).
  - No `CostTrendSvgChart`, aplicar `class="hidden md:block"` diretamente no componente ou em um wrapper `div`.
  - No `dashboard-empty-state`: manter padding `p-4 sm:p-6`, botões `hidden md:flex flex-wrap items-center gap-3` (evitando botões duplicados no mobile onde `DashboardMobileQuickActions` já provê os dois botões `h-12`, mas preservando os elementos `dashboard-empty-trip-btn` e `dashboard-empty-expense-btn` no DOM para compatibilidade com testes desktop e `happy-dom`).

```html
<!-- Trecho ilustrativo de composição responsiva em app/pages/index.vue -->
<div data-testid="screen-dashboard" class="space-y-4 sm:space-y-6">
  <UAlert v-if="showOfflineBanner" data-testid="dashboard-offline-banner" ... />

  <!-- Estados loading / error / unavailable preservados com p-4 sm:p-6 -->
  <template v-else>
    <div class="grid grid-cols-12 items-stretch gap-4 sm:gap-6">
      <HeroCostCard :hero="dashboard.hero" />
      <SecondaryStatsGrid
        :stats="dashboard.stats"
        :previous-month-label="dashboard.hero.previousMonthLabel"
      />
    </div>

    <div v-if="isEmptyMonth" data-testid="dashboard-empty-state" class="p-4 sm:p-6 ... ...">
      ...
      <div class="hidden flex-wrap items-center gap-3 md:flex">
        <!-- dashboard-empty-expense-btn / dashboard-empty-trip-btn preservados >= md -->
      </div>
    </div>

    <DashboardMobileQuickActions />

    <CostTrendSvgChart
      class="hidden md:block"
      :points="dashboard.trendSixMonths"
      :target-max-cost-per-km-reais="dashboard.hero.targetMaxCostPerKmReais"
    />

    <div
      v-if="!isEmptyMonth"
      data-testid="dashboard-tables"
      class="hidden gap-6 md:grid md:grid-cols-1 lg:grid-cols-2"
    >
      <RecentTripsTableCard ... />
      <RecentExpensesTableCard ... />
    </div>
  </template>
</div>
```

### 4.2 `HeroCostCard.vue` _(Dona: esta spec)_

- **Props:** `{ hero: DashboardSummaryResponse['hero'] }` (preservada sem novas props obrigatórias). Emits: nenhum.
- **Mudanças responsivas sem quebrar desktop:**
  - Raiz `<section data-testid="hero-cost-card">`: adicionar `min-w-0`, trocar `p-6` por `p-4 sm:p-6`, usar `shadow-amber-glow lg:shadow-[0_4px_25px_rgba(0,0,0,0.6)]` (reutilizando token `--shadow-amber-glow` da spec `01` no mobile e preservando a sombra desktop em `lg+`).
  - Cabeçalho (`INDICADOR MESTRE` + `dashboard-max-cost-badge`): `flex flex-wrap items-center justify-between gap-2` com `shrink-0` no badge para não comprimir em `320px`.
  - Bloco central: trocar `my-6` por `my-4 sm:my-6`; wrapper do valor em `flex flex-wrap items-baseline gap-x-2 gap-y-1`; valor `data-testid="hero-cost-per-km-value"` com `font-mono text-3xl min-[380px]:text-4xl sm:text-5xl font-extrabold tracking-tight text-white`; unidade `/ km` com `text-base sm:text-lg`.
  - Rótulos de proporção (`Combustível %`, `Pedágio %`, `Manut. %`): `mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[11px] text-highway-muted`, com `whitespace-nowrap` em cada `<span>` para quebrar entre itens inteiros em `320px–375px`.
  - `<AppRoadDivider class="absolute inset-x-0 bottom-0" />` mantido na base.

### 4.3 `SecondaryStatsGrid.vue` _(Dona: esta spec)_

- **Props:** `{ stats: DashboardSummaryResponse['stats']; previousMonthLabel: string }` (preservada). Emits: nenhum.
- **Mudanças responsivas sem quebrar desktop:**
  - Container `data-testid="secondary-stat-grid"`: trocar `grid-cols-2 gap-4` por `col-span-12 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-4 lg:col-span-8`.
  - Cada `<article>`: adicionar `min-w-0` e `p-3.5 sm:p-4` para habilitar truncamento real dentro das trilhas CSS Grid (`minmax(0, 1fr)` implícito) e respiro adequado em `380px–639px`.
  - Linha superior (`card.title` + `card.icon`/`card.topBadge`): `flex flex-wrap items-center justify-between gap-x-2 gap-y-1 font-mono text-[11px] sm:text-xs text-highway-muted`, com `min-w-0 truncate` em `card.title` e `shrink-0` no ícone/badge.
  - Valor (`card.value`): trocar `text-2xl` por `font-mono text-lg sm:text-xl xl:text-2xl font-bold break-words`.
  - Linha inferior (`card.footer` + `card.targetText`): `flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]` com `min-w-0 max-w-full` no `<span>` do footer para que `truncate` em `tire-shop` e `maintenance` funcione sem alargar o card.

### 4.4 `DashboardMobileQuickActions.vue` _(Novo — Dona: esta spec)_

- **Responsabilidade:** Exibir no fluxo mobile (`< md`) os dois botões grandes e ergonômicos inspirados na Tela 4 do protótipo (`L777–787`) para disparar rapidamente os cadastros operacionais via `useGlobalModals()`.
- **Props / Emits:** zero props obrigatórias e zero chamadas de rede/I/O direto (respeita `components-no-direct-io` da §2.2, usando `useGlobalModals()` como já faz `AppTopBar.vue`).

```ts
// Assinatura ilustrativa — app/components/dashboard/DashboardMobileQuickActions.vue
// Sem props ou emits; utiliza useGlobalModals() (apenas useState, sem I/O)
const { openTripModal, openExpenseModal } = useGlobalModals()
```

- **Estrutura e Estilo (`<= 55` linhas no SFC):**
  - Container: `<section aria-label="Ações rápidas" data-testid="dashboard-mobile-quick-actions" class="space-y-2.5 border-t border-asphalt-border pt-3 md:hidden">` (mantido no fluxo da página em vez de `position: fixed` para não criar dupla barra fixa sobre os KPIs acima da `AppMobileBottomNav` em telas de `568px` ou paisagem).
  - Botão 1 (`data-testid="mobile-quick-log-trip-btn"`): `type="button"`, `w-full h-12 rounded-lg bg-amber-default hover:bg-amber-hover active:scale-[0.99] text-asphalt-bg font-display text-base font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-amber-glow transition-transform`, ícone `i-lucide-plus` (`size-5`), texto `+ Lançar Viagem` (ou `Lançar Viagem` acompanhado do ícone `+`).
  - Botão 2 (`data-testid="mobile-quick-log-expense-btn"`): `type="button"`, `w-full h-12 rounded-lg bg-asphalt-surface hover:bg-asphalt-surface-light border-2 border-expense-blue active:scale-[0.99] text-expense-blue font-display text-base font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-transform`, ícone `i-lucide-plus` (ou `i-lucide-banknote`, `size-5`), texto `+ Lançar Despesa`.

### 4.5 `CostTrendSvgChart.vue` (`md+`) e `app/utils/dashboard-chart.ts` _(Dona: esta spec)_

- **Props / Emits:** `{ points: readonly MonthlyTrendPoint[]; targetMaxCostPerKmReais: number }` (preservadas).
- **Correção da distorção SVG em `md` (`768px`):**
  - Remover `preserveAspectRatio="none"` do `<svg data-testid="cost-trend-svg">`, restaurando a razão nativa do `viewBox="0 0 900 200"` (`4.5:1`) para impedir que marcadores `<circle>` virem elipses verticais e rótulos `<text>` fiquem esticados em `md`.
  - Substituir `<div class="relative h-64 w-full ...">` por `<div class="w-full overflow-x-auto rounded-sm border border-asphalt-border bg-asphalt-bg/60 p-3 sm:p-4">` com `<svg class="block aspect-[9/2] w-full min-w-[720px] lg:min-w-0" viewBox="0 0 900 200" ...>` (ou largura/altura proporcionais compatíveis com `better-tailwindcss`, mantendo altura visual próxima a `180–210px` sem achatar eixos em `1280×800`).
- **Extração obrigatória (§4.1 `max-lines <= 300`):**
  - Extrair `ChartGridTick`, `ChartBarPointGeometry`, `CostTrendChartGeometry`, constantes `CHART_*`, `resolveMarkerColor`, `buildChartBarPoint` e `buildCostTrendChartGeometry` de `app/utils/dashboard.ts` (`330` linhas) para `app/utils/dashboard-chart.ts` (`~115` linhas). `CostTrendSvgChart.vue` passa a importar `buildCostTrendChartGeometry` de `~/utils/dashboard-chart`.

### 4.6 `RecentSectionCard.vue`, `RecentTripsTableCard.vue` e `RecentExpensesTableCard.vue` (`md+`) _(Dona: esta spec)_

- **`RecentSectionCard.vue`:**
  - `<section :data-testid="cardTestId">` recebe `min-w-0`.
  - Cabeçalho: `<div class="mb-3 flex items-center justify-between gap-2">`, container esquerdo `<div class="flex min-w-0 items-center gap-2">`, dot com `shrink-0`, `<h3>` com `truncate font-display text-base tracking-wide text-white uppercase` e `<NuxtLink>` com `shrink-0 whitespace-nowrap`.
- **`RecentTripsTableCard.vue` e `RecentExpensesTableCard.vue`:**
  - Props atuais (`trips`/`totalCount` e `expenses`/`totalCount`) permanecem obrigatórias; prop opcional `syncStatusById?: ReadonlyMap<number, OutboxStatus> | Record<number, OutboxStatus>` pode ser passada por `index.vue` sem quebrar nenhuma chamada existente em testes.
  - Células `<th>` e `<td>`: adicionar `pr-3 whitespace-nowrap last:pr-0` (e na coluna de rota/estabelecimento manter `max-w-44 truncate pr-3` em `RecentExpensesTableCard` e `max-w-48 truncate pr-3` em `RecentTripsTableCard`), evitando colunas coladas ou quebra de `R$` separado do número.
  - Badges de categoria e recibo em `RecentExpensesTableCard`: `inline-block whitespace-nowrap`.
  - Quando um item exibido na tabela possuir status local não sincronizado (`localTempId < 0` ou edição pendente na outbox), exibir `<ItemSyncBadge>` (dona spec `02`) ao lado da data/rota de forma compacta.

### 4.7 Referências a Componentes de Outras Specs (Sem Redefinição)

- **Shell e Competência:** `AppMobileTopBar.vue`, `AppMobileBottomNav.vue`, `AppSidebar.vue`, `AppTopBar.vue` → spec [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md).
- **Sync / Badges / Outbox:** `TelemetrySyncBadge.vue`, `ItemSyncBadge.vue`, `useNetworkStatus.ts`, `useOfflineStorage.ts`, `useOfflineOutbox.ts` → spec [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md).
- **Modais / Bottom Sheets de Lançamento:** `TripFormModal.vue` / `TripFormBody.vue` → spec [`07-viagens.md`](./07-viagens.md); `ExpenseFormModal.vue` / `ExpenseFormBody.vue` → spec [`08-despesas.md`](./08-despesas.md).
- **Central de Resolução de Conflitos:** `OfflineSyncCard.vue` em `/settings#offline-sync` → spec [`09-configuracoes.md`](./09-configuracoes.md).

---

## 5. Estados (`vazio`, `loading`, `erro`, `offline`, `pendente`, `conflito`)

| Estado                                                     | Condição em `index.vue` / `useDashboard`                                                                    | Comportamento Visual e Contratos (`data-testid`)                                                                                                                                                                                                                                                                                                                                             |
| :--------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Loading**                                                | `pending && !dashboard` (sem cache local disponível para `selectedMonth`)                                   | Mantém `data-testid="dashboard-loading-state"` (`p-4 sm:p-6`). Se o `readCache` do mês já existir no IndexedDB, o composable hidrata os dados imediatamente enquanto revalida em segundo plano, evitando flicker de loading quando já há snapshot local.                                                                                                                                     |
| **Erro (Online)**                                          | `error && !dashboard && isOnline`                                                                           | Mantém `UAlert` `data-testid="dashboard-error-state"` e botão `data-testid="dashboard-retry-btn"` (`min-h-11 sm:min-h-8` para toque mobile confortável).                                                                                                                                                                                                                                     |
| **Offline sem Cache do Mês**                               | `!dashboard && !isOnline && pendingOfflineItemsForMonth === 0`                                              | Exibe `data-testid="dashboard-unavailable-state"` (ou `dashboard-error-state` se `error` prévio sem fallback) com mensagem específica em `pt-BR`: _"Você está offline e não há resumo em cache para esta competência. Reconecte-se ou lance uma viagem/despesa localmente."_ + atalho `<DashboardMobileQuickActions />` abaixo no mobile.                                                    |
| **Vazio (`isEmptyMonth`)**                                 | `dashboard` carregado com `totalKm === 0`, `recentTrips.length === 0` e `recentExpenses.length === 0`       | Mantém `data-testid="dashboard-empty-state"` (`p-4 sm:p-6`). Em `>= md` exibe os botões inline `dashboard-empty-trip-btn` e `dashboard-empty-expense-btn`; em `< md` oculta os botões inline (`hidden md:flex`) e delega aos botões `h-12` de `<DashboardMobileQuickActions />`. O primeiro lançamento offline na competência tira o mês do estado vazio imediatamente via overlay otimista. |
| **Offline com Cache (`isFromOfflineCache`)**               | Sem resposta fresca de rede, usando snapshot `readCache` de `driver:${driverId}:dashboard:${selectedMonth}` | Renderiza o dashboard completo normalmente e exibe `data-testid="dashboard-offline-banner"` no topo em tom informativo/âmbar indicando _"Exibindo dados salvos localmente"_ + horário do último cache (`lastCachedAtLabel`).                                                                                                                                                                 |
| **Pendente de Sincronização (`hasPendingOfflineOverlay`)** | Existem itens na `outbox` (`pendente`, `sincronizando`, `erro`) afetando o motorista/mês                    | Hero, 8 KPIs, proporções, ponto atual de `trendSixMonths` e listas recentes são recalculados otimisticamente no cliente. O `dashboard-offline-banner` informa _"Inclui N alteração(ões) local(is) aguardando sincronização"_ com link para `/settings#offline-sync` e ação `"Sincronizar agora"` quando `isOnline` for `true`.                                                               |
| **Conflito (`offlineConflictCount > 0`)**                  | Um ou mais itens da `outbox` receberam HTTP `409 Conflict`                                                  | Eleva o tom do `dashboard-offline-banner` para alerta de erro (`color="error"`), exibe _"Há N conflito(s) de sincronização pendente(s) de revisão"_ e botão direto `min-h-11 sm:min-h-8` para `/settings#offline-sync` (`OfflineSyncCard.vue`, spec `09`), sem descartar nem sobrescrever silenciosamente dados locais.                                                                      |

---

## 6. Formulários, Cache Local e Sincronização Offline (`useDashboard.ts`)

### 6.1 Relação com Formulários (Delegação a `07` e `08`)

O Painel Principal **não** possui formulários embutidos nem define regras de entrada próprias:

- `+ Lançar Viagem` (`DashboardMobileQuickActions` `< md` / `AppTopBar` `>= lg` / `dashboard-empty-trip-btn`) abre `TripFormModal` (`TripFormBody` validado via `tripPayloadSchema` em `shared/schemas/trip.schema.ts`, dona `07-viagens`).
- `+ Lançar Despesa` abre `ExpenseFormModal` (`ExpenseFormBody` validado via `expensePayloadSchema` em `shared/schemas/expense.schema.ts`, dona `08-despesas`).
- Quando submetidos offline, os composables `useTrips` (`07`) e `useExpenses` (`08`) gravam o `OutboxItem` validado por Zod no IndexedDB (`02`) e chamam `invalidateDashboardCache(...)`, refletindo imediatamente no Dashboard sem precisar recarregar a página.

### 6.2 Correção da Armadilha de `consumeDirtyCacheFlag` e `clearNuxtData`

No código atual (`app/composables/useDashboard.ts`, `L39–62`), `invalidateDashboardCache(true)` e `consumeDirtyCacheFlag` chamam `clearNuxtData('dashboard-summary')` incondicionalmente. Se uma viagem/despesa for salva offline e o usuário voltar a `/`, o `clearNuxtData` destrói o dado em memória e `useApiFetch` falha sem rede, derrubando a tela para erro.

**Regras obrigatórias na atualização de `useDashboard.ts`:**

1. **`invalidateDashboardCache(clearImmediately = false)`:**
   - Verifica `isOnline` (via `useNetworkStatus` / estado compartilhado `estrada-telemetry-online`).
   - Se `!isOnline.value`: marca `dirtyFlag.value = true` e **NÃO** executa `clearNuxtData(DASHBOARD_CACHE_KEY)` nem `refreshNuxtData(DASHBOARD_CACHE_KEY)` pela rede; apenas incrementa/dispara um gatilho reativo leve (ex.: `outboxRevision` vindo de `useOfflineOutbox`) para recomputar o overlay otimista sobre o cache local.
   - Se `isOnline.value`: mantém o fluxo atual (`clearNuxtData` apenas se `clearImmediately`, seguido de `refreshNuxtData(DASHBOARD_CACHE_KEY)`).
2. **`consumeDirtyCacheFlag(flagKey, cacheKey, isOnline)`:**
   - Só limpa `clearNuxtData(cacheKey)` e zera `dirtyFlag.value` quando `import.meta.client && dirtyFlag.value && isOnline.value`! Enquanto offline, mantém o cache atual protegido como base até a primeira resposta online `200 OK` bem-sucedida.
3. **Persistência e Hidratação do IndexedDB (`readCache` — Spec `02`):**
   - Chave canônica por motorista e competência: `driver:${driverId}:dashboard:${selectedMonth.value}` (`resource: 'dashboard'`, `scopeKey: selectedMonth.value`).
   - Sempre que `asyncData.data.value?.data` for recebido com sucesso do servidor (online), persistir em `readCache` via `useOfflineStorage`.
   - Em `onMounted` e ao trocar `selectedMonth` ou `driverId` no cliente, se `asyncData.data.value?.data` estiver nulo (cold-start offline, erro de rede ou troca de mês offline), ler o snapshot em `readCache` para `selectedMonth`.
   - Caso não haja `readCache` do mês selecionado, mas existam `OutboxItem`s naquela competência, sintetizar uma base zerada usando `driverProfile` e metas (`targetMaxCostPerKmReais`, `targetKmPerLiter`) de `readCache` (`driver:${driverId}:settings`) ou do `sessionSnapshot`, permitindo visualizar os lançamentos locais daquele mês.

```ts
// Assinatura ilustrativa — app/composables/useDashboard.ts
export interface DashboardState {
  dashboard: ComputedRef<DashboardFullPayload | null>
  pending: ComputedRef<boolean>
  error: Ref<NuxtError<unknown> | undefined>
  refresh: () => Promise<void>
  isFromOfflineCache: ComputedRef<boolean>
  hasPendingOfflineOverlay: ComputedRef<boolean>
  offlinePendingCount: ComputedRef<number>
  offlineConflictCount: ComputedRef<number>
  lastCachedAtLabel: ComputedRef<string | null>
  syncStatusByTripId: ComputedRef<ReadonlyMap<number, OutboxStatus>>
  syncStatusByExpenseId: ComputedRef<ReadonlyMap<number, OutboxStatus>>
}
```

> **Fronteira com Spec `11`:** `usePrintReport` permanece exportado em `app/composables/useDashboard.ts` preservando sua assinatura atual; a adaptação offline de `/reports/print` é especificada em [`11-relatorio-impressao.md`](./11-relatorio-impressao.md).

### 6.3 Regras do Overlay Otimista (`app/utils/dashboard-offline.ts`)

Para respeitar o limite `max-lines <= 300` em `useDashboard.ts` e o isolamento `app/** ↛ server/**` (§2.2, Gate G7/G8), toda a matemática pura do overlay fica isolada em `app/utils/dashboard-offline.ts`, utilizando **exclusivamente** utilitários de `#shared/utils/units`, `#shared/utils/telematics`, `#shared/utils/competence` e schemas `#shared/schemas/*` (sem importar `server/`):

```ts
// Assinatura ilustrativa — app/utils/dashboard-offline.ts
export interface DashboardOverlayContext {
  baseDashboard: DashboardFullPayload
  selectedMonth: string
  outboxItems: readonly OutboxItem[]
  cachedTripsForMonth?: readonly TripDto[]
  cachedExpensesForMonth?: readonly ExpenseDto[]
}

export interface DashboardOverlayResult {
  payload: DashboardFullPayload
  hasLocalMutations: boolean
  syncStatusByTripId: ReadonlyMap<number, OutboxStatus>
  syncStatusByExpenseId: ReadonlyMap<number, OutboxStatus>
}

export function applyDashboardOfflineOverlay(ctx: DashboardOverlayContext): DashboardOverlayResult
```

**Regras de projeção sobre `baseDashboard` (para itens com status `pendente`, `sincronizando`, `erro` ou `conflito` — nunca `sincronizado`):**

1. **Operações de Viagem (`entityType === 'trip'`):**
   - **Filtragem por competência:** apenas viagens cuja `tripDate` pertença a `selectedMonth` (`YYYY-MM-*`) afetam os KPIs do mês (em `update` que alterou `tripDate` de/para `selectedMonth`, subtrai do mês antigo se era `selectedMonth` e soma se o novo mês é `selectedMonth`).
   - **Delta de Viagem:** calcula `distanceKm = kmEnd - kmStart`, `tripFuelDeciliters = toDeciliters(fuelLiters)`, `grossFreightCents = toCents(freightValueReais)` e `tripsCount` (`+1` em `create`, `-1` em `delete`, líquido em `update` usando snapshot anterior).
   - **Efeito cascata em Despesas Vinculadas (fiel a `TripService` e `02` §3.3 item 5):**
     - Cada viagem cria/atualiza/remove virtualmente até **2 despesas vinculadas** (não duplicadas na outbox):
       - Se `fuelCostReais > 0`: categoria `'combustivel'`, valor `toCents(fuelCostReais)`, litragem `toDeciliters(fuelLiters)`, descrição `"Abastecimento Percurso: ${origin} → ${destination}"`, recibo `invoiceNumber ? "NF-e ${invoiceNumber}" : "Viagem"`.
       - Se `tollCostReais > 0`: categoria `'pedagio'`, valor `toCents(tollCostReais)`, litragem `null`, descrição `"Pedágios Percurso: ${origin} → ${destination}"`, recibo `"Via TAG / Percurso"`.
2. **Operações de Despesa Avulsa (`entityType === 'expense'`):**
   - Soma/subtrai em centavos inteiros (`toCents`) por categoria (`combustivel`, `pedagio`, `borracharia`, `manutencao`, `alimentacao`, `outros`), contadores (`recordsCount` / `daysCount` / `refuelingsCount`) e `totalExpenseFuelDeciliters` quando `category === 'combustivel'`.
   - Atualiza `lastDescription` de `borracharia` e `manutencao` com base na lista resultante ordenada (`expenseDate desc`, itens locais `localTempId < 0` priorizados por `createdAt desc`).
3. **Recálculo dos Blocos Consolidados (usando aritmética inteira sem divisão por zero):**
   - **`hero`:** recalcula `costPerKmReais = totalKm > 0 ? fromCents(Math.round(totalExpensesCents / totalKm)) : 0` e `proportions` (`fuelPercent`, `tollPercent`, `maintenanceOthersPercent` somando `100` ou `0/0/0`), mantendo `deltaPercentVsPrevious` e `deltaReaisPerKmVsPrevious` coerentes com o custo/km do mês anterior.
   - **`stats` (8 KPIs):** recalcula `kmDriven` (`totalKm` e `deltaKmVsPrevious`), `dieselAverage` (`kmPerLiter` e `isTargetMet`), `fuel` (`totalReais`, `totalLiters`, `avgPricePerLiterReais`, `refuelingsCount`), `tolls` (`totalReais`, `costPerKmReais`, `recordsCount`), `tireShop`, `maintenance`, `food` (`dailyAverageReais`) e `netMargin` (`grossFreightReais`, `totalExpensesReais`, `netMarginReais`, `marginPercent`).
   - **`recentTrips` / `recentExpenses`:** mescla os itens virtuais/editados, remove os excluídos, ordena por data decrescente e mantém o top `5` (`recentTripsCount` / `recentExpensesCount` atualizados).
   - **`trendSixMonths` (`>= md`):** atualiza os valores `dieselPerKmReais`, `tollPerKmReais`, `maintenanceOthersPerKmReais`, `totalCostPerKmReais` e `isAboveTarget` do ponto correspondente a `selectedMonth` (e de outros meses da janela de 6 meses caso tenham sido editados offline com agregado conhecido em `readCache`).
4. **Reconciliação ao Voltar Online:** quando `drainOutbox()` conclui itens (`sincronizado`), o watcher em `useDashboard` dispara `refreshNuxtData(DASHBOARD_CACHE_KEY)`, grava o novo payload autoritativo do SQLite em `readCache` e remove o item `sincronizado` da projeção otimista, evitando contagem dupla.

---

## 7. Biometria

**Sem ocorrência nesta tela.** Nem a Tela 4 de [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (`L650–794`) nem `app/pages/index.vue` e `app/components/dashboard/*` contêm autenticação, verificação ou configuração biométrica (conforme decisão transversal em [`00-overview.md`](./00-overview.md) §7 e [`03-login.md`](./03-login.md)).

---

## 8. Acessibilidade e Desempenho

- **Hierarquia e Semântica (`vuejs-accessibility`):**
  - Mantém `<h1 class="sr-only">Painel Principal — {{ formattedMonthLabel }}</h1>`, `<h2>` em `HeroCostCard` e `dashboard-empty-state`, e `<h3>` em `CostTrendSvgChart` e `RecentSectionCard`.
  - Banner offline (`dashboard-offline-banner`) usa `role="status"` / `aria-live="polite"` para anunciar mudanças de estado sem roubar foco do teclado.
  - Pontos decorativos (`span.rounded-full`) e `<AppRoadDivider>` mantêm `aria-hidden="true"`.
  - `CostTrendSvgChart.vue` preserva `role="img"`, `<title>` e `aria-label` descritivo; o container `overflow-x-auto` permite rolagem por teclado em `md` sem armadilha de foco.
- **Alvos de Toque, Foco e Anti-Zoom iOS:**
  - Botões de `DashboardMobileQuickActions.vue` têm altura fixa `h-12` (`48px` >= `44px`), largura `w-full` e anel de foco `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default`.
  - Botões de ação dentro de `dashboard-error-state` e `dashboard-offline-banner` recebem `min-h-11 sm:min-h-8` para atingir `>= 44px` no mobile sem alterar a densidade desktop.
  - Não há `<input>` diretamente em `index.vue` (os modais/sheets abertos pelos CTAs seguem `text-base sm:text-sm` conforme `01`, `07` e `08`).
- **Contraste (WCAG AA `>= 4.5:1`):**
  - Valores principais `#ffffff` sobre `#1d1d20` (`~13.8:1`); rótulos `highway-muted` (`#9ca3af`) sobre `#1d1d20` (`~6.3:1`); botão primário `#141416` sobre `#ffb400` (`~9.6:1`); botão secundário `#7aa8ff` sobre `#1d1d20` (`~6.6:1`).
- **Desempenho:**
  - Alternância de blocos `< md` vs `>= md` feita 100% por CSS (`md:hidden` / `hidden md:block` / `hidden md:grid`), zero _hydration mismatch_ e zero recálculo de JS em eventos `resize`.
  - Listas recentes sempre fatiadas em no máximo `5` linhas (`recentTrips.slice(0, 5)` / `recentExpenses.slice(0, 5)`).
  - Cálculo de `applyDashboardOfflineOverlay` em inteiros (`O(N)` sobre itens da outbox do mês) encapsulado em `computed` reativo sem efeitos colaterais.

---

## 9. Estratégia de Testes

| Camada                              | Arquivo(s)                                                                                                        | Cenários Obrigatórios                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| :---------------------------------- | :---------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Unitário (`Node`)**               | `test/unit/dashboard-chart.spec.ts` _(novo)_, `test/unit/dashboard-offline.spec.ts` _(novo)_                      | • `buildCostTrendChartGeometry` com pontos normais, zerados e acima da meta (zero `NaN`, cores `#ef4444`/`#ffb400`).<br>• `applyDashboardOfflineOverlay`: criação de viagem offline atualiza `kmDriven`, `dieselAverage`, `netMargin`, `recentTrips` **e** gera despesas vinculadas de `combustivel`/`pedagio` atualizando `hero.costPerKmReais` e `hero.proportions`; edição mudando competência/categoria; exclusão decrementando totais e restaurando top 5; mês vazio inicial sem divisão por zero; exclusão de itens `sincronizado` para não duplicar.                                                                                                                                                                                                                                         |
| **Nuxt / Componente (`happy-dom`)** | `test/nuxt/dashboard.spec.ts`, `test/nuxt/index.spec.ts`                                                          | • Preservar 100% dos testes existentes (`HeroCostCard`, `SecondaryStatsGrid`, `CostTrendSvgChart`, `Recent*TableCard`, estados `error`, `empty`, `unavailable`, `delayed`).<br>• Verificar ausência de `preserveAspectRatio="none"` em `CostTrendSvgChart`.<br>• Verificar `DashboardMobileQuickActions` disparando `openTripModal()` e `openExpenseModal()`.<br>• Verificar que `invalidateDashboardCache(true)` e `consumeDirtyCacheFlag` com `isOnline = false` **não** limpam dados em cache e hidratam `readCache` + overlay da outbox.<br>• Verificar renderização de `dashboard-offline-banner` nos estados `offline`, `pendente` e `conflito`.                                                                                                                                              |
| **E2E (`Playwright`)**              | `test/e2e/dashboard-and-export.spec.ts` _(preservado)_ + `test/e2e/dashboard-responsive-offline.spec.ts` _(novo)_ | • **Desktop (`1280×800`):** toda a suíte atual (`dashboard-and-export.spec.ts`) verde sem regressão (Hero, 8 KPIs, gráfico SVG, tabelas e troca de competência).<br>• **Mobile (`390×844` e `320×568`):** `scrollWidth <= clientWidth` (zero overflow); `CostTrendSvgChart` e `dashboard-tables` ocultos (`toBeHidden()`); `DashboardMobileQuickActions` visível com altura `>= 48px`; clicar `+ Lançar Viagem` offline (`context.setOffline(true)`), salvar no Bottom Sheet, conferir atualização imediata do Hero + KPIs + banner offline, executar `page.reload()` ainda offline confirmando persistência, reconectar (`setOffline(false)`) e validar reconciliação única com o banco.<br>• **Tablet (`768×1024`):** gráfico SVG visível sem distorção e tabelas legíveis sem vazamento lateral. |

---

## 10. Gates da CONSTITUTION Aplicáveis (G1–G14)

| Gate                                            | Exigência Específica para esta Spec                                                                                                                                                                                                                                                                                                                            |
| :---------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **G1 (`format:check`)**                         | Formatação Prettier e ordenação de classes Tailwind nos 7 componentes + `index.vue` + novos utils.                                                                                                                                                                                                                                                             |
| **G2 (`lint`, 0 warnings)**                     | Conformidade com `better-tailwindcss` (proibido `hidden` + `grid` no mesmo breakpoint; usar `hidden gap-6 md:grid ...`), `vuejs-accessibility`, `NO_ZOD_OBJECT_OUTSIDE_SCHEMAS_RULE`, `components-no-direct-io` (zero `$fetch`/`useFetch`/`useAsyncData`/`useApiFetch` em `app/components/dashboard/*`) e `@typescript-eslint/explicit-module-boundary-types`. |
| **G3 (`typecheck`)**                            | `vue-tsc` em `strict: true`, `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`.                                                                                                                                                                                                                                                                        |
| **G4 (Tamanho & Complexidade §4.1)**            | Extração obrigatória de `app/utils/dashboard-chart.ts` baixando `app/utils/dashboard.ts` (`330` → `~215` linhas `<= 300`); `app/utils/dashboard-offline.ts` `<= 300`; funções `<= 50` linhas, complexidade ciclomática `<= 10`, cognitiva `<= 15`; todo SFC `.vue <= 250` linhas e `<= 8` props.                                                               |
| **G5 (`dup:check`)**                            | `jscpd <= 3%`: reusar `#shared/utils/units`, `#shared/utils/telematics` e `#shared/utils/competence` em `dashboard-offline.ts`.                                                                                                                                                                                                                                |
| **G6 (`unused:check`)**                         | `knip` limpo após mover `buildCostTrendChartGeometry` para `dashboard-chart.ts` (remover export antigo de `dashboard.ts` se não houver consumidor externo).                                                                                                                                                                                                    |
| **G7 & G8 (`deps:check` / `test:arch`)**        | Garantir que `app/utils/dashboard-offline.ts` e `useDashboard.ts` **nunca** importem `server/**` (§2.2).                                                                                                                                                                                                                                                       |
| **G9 (`test:coverage`)**                        | Cobertura `>= 90%` em linhas e branches nos novos/alterados (`dashboard-chart.ts`, `dashboard-offline.ts`, `useDashboard.ts`, `DashboardMobileQuickActions.vue` e componentes dashboard).                                                                                                                                                                      |
| **G10 (`build`)**                               | `npm run build` sem erros de compilação SSR/CSR nem warnings de hidratação.                                                                                                                                                                                                                                                                                    |
| **G11 & G12 (`audit:check` / `secrets:check`)** | Zero dependências novas nesta spec; zero tokens/chaves reais em testes ou exemplos.                                                                                                                                                                                                                                                                            |
| **G13 (`test:e2e`)**                            | Fluxos desktop (`1280×800`), tablet (`768×1024`) e mobile (`390×844`) online/offline aprovados.                                                                                                                                                                                                                                                                |
| **G14 (`test:load:smoke`)**                     | Não aplicável diretamente se esta spec não alterar rotas/queries de `server/api/`.                                                                                                                                                                                                                                                                             |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### 11.1 Checklist Verificável de Aceite

- [ ] Em `< 768px` (`320px`, `390px`, `640px`), `/` exibe `HeroCostCard` + `SecondaryStatsGrid` (1 col `< 380px`, 2 cols `>= 380px`) + `DashboardMobileQuickActions` (`h-12` empilhados), mantendo `CostTrendSvgChart` e `dashboard-tables` ocultos (`hidden md:block` / `hidden md:grid`) e `scrollWidth <= clientWidth`.
- [ ] Em `>= 768px` (`768px`, `1024px`, `1280px`), `/` preserva integralmente Hero + 8 KPIs + `CostTrendSvgChart` (sem `preserveAspectRatio="none"` e sem distorção de círculos/eixos) + `RecentTripsTableCard` e `RecentExpensesTableCard` com `min-w-0`, `shrink-0` e `whitespace-nowrap`.
- [ ] Todos os `data-testid` existentes de `index.vue` e `app/components/dashboard/*` permanecem funcionando e `test/e2e/dashboard-and-export.spec.ts` passa sem regressão.
- [ ] `app/utils/dashboard.ts` fica com `<= 300` linhas após extração de `app/utils/dashboard-chart.ts`, e `useDashboard.ts` + `dashboard-offline.ts` respeitam todos os limites da §4.1 e §2.2.
- [ ] Criar, editar ou excluir viagens/despesas offline não apaga o painel (`consumeDirtyCacheFlag` / `invalidateDashboardCache` protegidos quando `!isOnline.value`), atualiza otimisticamente Hero, 8 KPIs, `trendSixMonths` e listas recentes sobre o `readCache` do IndexedDB, persiste após reload offline e exibe o `dashboard-offline-banner` com link para `/settings#offline-sync`.

### 11.2 Dependências de Outras Specs

- **`01-fundacao-responsiva`:** fornece `AppMobileTopBar`, `AppMobileBottomNav`, `AppResponsiveOverlay`, tokens `--shadow-amber-glow` / `pt-safe` / `pb-safe` e comportamento `hidden lg:flex` do shell desktop.
- **`02-offline-sincronizacao`:** fornece `useNetworkStatus`, `useOfflineStorage` (`readCache`), `useOfflineOutbox` (`OutboxItem`), `ItemSyncBadge`, e garantia de sessão offline em `useAuthSession`.
- **`07-viagens` e `08-despesas`:** fornecem os overlays `TripFormModal` / `ExpenseFormModal` acionados por `DashboardMobileQuickActions` e disparam `invalidateDashboardCache` após enfileirar mutações.
- **`09-configuracoes`:** fornece `OfflineSyncCard.vue` (`/settings#offline-sync`) para onde o `dashboard-offline-banner` encaminha o motorista em caso de pendências/conflitos.

### 11.3 Pontos em Aberto

1. **Faixa Tablet (`768px–1023px`, `md` até `< lg`) com mês populado:** com `AppTopBar` em `hidden lg:flex` (`01`) e `DashboardMobileQuickActions` em `md:hidden`, o usuário em `768px–1023px` na rota `/` (quando `!isEmptyMonth`) dependeria de atalhos no `AppMobileTopBar` (`01`) ou das páginas `/trips` e `/expenses` para lançar viagem/despesa. Confirmar durante implementação da `01` se `AppMobileTopBar` exibirá atalho `+` nessa faixa ou se `DashboardMobileQuickActions` deve permanecer estritamente `md:hidden`.
2. **Competência nunca visitada antes durante modo offline:** definir se ao trocar o seletor mensal offline para um mês sem `readCache`, `useDashboard` deve sintetizar um payload base zerado usando `driverSettings` em cache (caso existam mutações locais naquele mês) ou exibir diretamente `dashboard-unavailable-state` com mensagem específica de ausência de cache histórico.
3. **Resolução de snapshot prévio em edição/exclusão fora do Top 5:** garantir no desenho final de `useOfflineOutbox` (`02`) que edições/exclusões offline de viagens ou despesas mais antigas que as 5 listadas em `recentTrips`/`recentExpenses` consultem o `readCache` completo de `trips`/`expenses` do mês (ou carreguem `previousSnapshot` no `OutboxItem`) para que o delta nos KPIs seja exato.
4. **Proporção vertical do `CostTrendSvgChart` em `1280px+`:** confirmar visualmente no Playwright em `1280×800` que a altura proporcional resultante sem `preserveAspectRatio="none"` mantém boa legibilidade dos rótulos do eixo X/Y equivalente à altura anterior (`h-64`).

---

## 12. Sugestões Futuras (Fora do Escopo Atual)

Elementos presentes apenas em `estrada-plus-prototype.html` (`L650–794`) deixados **fora** desta entrega:

1. Subtítulo `"11 Viagens Concluídas"` embutido dentro da barra do seletor mensal (`L684`) — no sistema atual a contagem aparece no badge da `AppMobileBottomNav` (`01`) e nos links `Ver todas (N)`.
2. Marca d'água gigante `"KM"` no fundo do `HeroCostCard` (`L691`) e frase `"Lucro estimado por km: R$ 2,82"` no rodapé do Hero (`L709`).
3. Subtítulos ilustrativos estáticos dos cards (`"3 rotas interestaduais"`, `"Excelente p/ 37t"`, `"38 praças (Tag)"`, `"2 recapagens"`, `"Troca óleo 100k"` — `L723–761`) — substituídos pelas métricas dinâmicas calculadas por `ReportService`.
4. Card `"Alimentação & Pernoite"` em `col-span-2` isolado (`L765`) — substituído pelo grid uniforme de 8 KPIs incluindo `Sobra Líquida`.
5. Modo "Sol Forte" (`.sunlight-mode`) e simulação de alternância de rede por toque no badge (`toggleSync()`, `L653`).
