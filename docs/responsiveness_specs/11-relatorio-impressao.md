# 11 — Especificação Técnica: Relatório de Impressão Contábil (`/reports/print`)

> **Status:** Especificação técnica (Fase 2 — sem alteração de código-fonte ou dependências)
> **Dona de:** `app/layouts/print.vue`, `app/pages/reports/print.vue` e subcomponentes extraídos em `app/components/reports/` (`PrintReportHeader.vue`, `PrintReportSummary.vue`, `PrintTripsTable.vue`, `PrintExpensesTable.vue`)
> **Base normativa:** [CONSTITUTION.md](../../.agents/CONSTITUTION.md) (v2.0.0) · [00-overview.md](./00-overview.md) · [01-fundacao-responsiva.md](./01-fundacao-responsiva.md) · [02-offline-sincronizacao.md](./02-offline-sincronizacao.md) · [raw_specs/07-painel-principal-e-relatorios.md](../raw_specs/07-painel-principal-e-relatorios.md)

---

## 1. Visão Geral

| Origem                                                        | Referência                                                                                                                                            | Rota / Artefato Nuxt                                    | Tipo de Relação                                                                    |
| :------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------ | :--------------------------------------------------------------------------------- |
| **Protótipo Mobile** (`estrada-plus-prototype.html`)          | **Nenhuma tela correspondente** _(verificada cobertura 100% nas `1.483` linhas; a Tela 10 `renderSettings` `L1360–1373` prevê apenas exportação CSV)_ | `app/pages/reports/print.vue` (`/reports/print`)        | **Rota sem protótipo mobile**                                                      |
| **Sistema Desktop** (`estrada-desktop.html`) & Spec Funcional | `L1348–1360` (_Exportação Contábil_ → `Imprimir Relatório Mensal PDF`) · `raw_specs/07` (`RN-DASH-06`, §7.1)                                          | `app/pages/reports/print.vue` + `app/layouts/print.vue` | **Origem desktop preservada (`1:1` em A4, adaptada para pré-visualização mobile)** |

### Contexto Arquitetural e Alerta de Gate G4 (`max-lines <= 250`)

- `/reports/print` recebe opcionalmente `?month=YYYY-MM` (validado via `competenceMonthSchema`, com fallback para `selectedMonth` de `useCompetencePeriod()`), sendo acionada a partir de `AccountingExportCard.vue` em `/settings` (dona: `09-configuracoes.md`).
- A rota utiliza o layout dedicado `app/layouts/print.vue` (`layout: 'print'`), independente do shell escuro `default.vue` (não renderiza `AppSidebar`, `AppTopBar`, `AppMobileTopBar` nem `AppMobileBottomNav`).
- **Alerta crítico de Gate G4 (`eslint.config.mjs` `L134` — `max-lines <= 250` para SFC `.vue`):** `app/pages/reports/print.vue` possui atualmente **`265` linhas** totais (`39` de `<script>`, `225` de `<template>`). Qualquer acréscimo de classes responsivas ou faixa de status offline fará o arquivo violar o Gate G4. **É obrigatória a extração de subcomponentes em `app/components/reports/`** (`PrintReportHeader.vue`, `PrintReportSummary.vue`, `PrintTripsTable.vue` e `PrintExpensesTable.vue`) para manter a página e todos os novos componentes bem abaixo de `250` linhas.

---

## 2. Estado Atual × Alvo

| Artefato                                                                   | Estado Atual                                                                           | Estado Alvo (Mobile-First + Offline-First)                                                                                                                                               |                                             Ação                                              | Spec Dona                          |
| :------------------------------------------------------------------------- | :------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------: | :--------------------------------- |
| `app/layouts/print.vue` (`24` linhas)                                      | `min-h-screen bg-white p-6 md:p-10 print:p-0`; `@page { size: A4; margin: 12mm; }`     | `min-h-dvh p-4 sm:p-6 md:p-10 print:min-h-0 print:p-0`; `@page` A4 preservado integralmente                                                                                              |                                          **Adaptar**                                          | `11` (esta)                        |
| `app/pages/reports/print.vue` (`265` linhas)                               | Página monolítica com toolbar, cabeçalho, resumo e 2 tabelas inline; só busca via rede | Orquestrador fino (`~115–135` linhas): toolbar responsiva (`min-h-11`, `w-full sm:w-auto`), faixa offline/pendências (`print:hidden`), estados e composição dos subcomponentes           |                                     **Adaptar / Reduzir**                                     | `11` (esta)                        |
| `app/components/reports/PrintReportHeader.vue`                             | Inexistente (inline `L101–137` em `print.vue`)                                         | Cabeçalho contábil responsivo (`text-xl sm:text-2xl print:text-2xl`, `text-left sm:text-right print:text-right`, `grid-cols-1 sm:grid-cols-3 print:grid-cols-3`)                         |                                      **Extrair / Criar**                                      | `11` (esta)                        |
| `app/components/reports/PrintReportSummary.vue`                            | Inexistente (inline `L139–184` em `print.vue`)                                         | Resumo operacional/financeiro (`grid-cols-1 min-[400px]:grid-cols-2 sm:grid-cols-3 print:grid-cols-3`)                                                                                   |                                      **Extrair / Criar**                                      | `11` (esta)                        |
| `app/components/reports/PrintTripsTable.vue`                               | Inexistente (inline `L186–223` em `print.vue`)                                         | Wrapper `overflow-x-auto print:overflow-visible` + tabela preservando `data-testid="print-trips-table"` e `whitespace-nowrap` em datas/números/moeda                                     |                                      **Extrair / Criar**                                      | `11` (esta)                        |
| `app/components/reports/PrintExpensesTable.vue`                            | Inexistente (inline `L225–262` em `print.vue`)                                         | Wrapper `overflow-x-auto print:overflow-visible` + tabela preservando `data-testid="print-expenses-table"` e `whitespace-nowrap` em datas/categorias/valores                             |                                      **Extrair / Criar**                                      | `11` (esta)                        |
| `usePrintReport` (`app/composables/useDashboard.ts`, `141` linhas)         | Executa 3 `useApiFetch` online sem cache IndexedDB nem projeção da outbox              | Persiste respostas no `readCache`, hidrata do IndexedDB quando offline + aplica projeção otimista da `outbox`, expõe `isOfflineFallback`, `unsyncedCount`, `errorCount`, `conflictCount` | **Adaptar** _(extrair `usePrintReport.ts` se `useDashboard.ts` se aproximar de `300` linhas)_ | `10` / `02` _(consumido por `11`)_ |
| `app/components/settings/AccountingExportCard.vue` (`49` linhas)           | Link `<NuxtLink>` para `/reports/print?month=...`                                      | Link preservado funcionando offline quando houver competência em cache                                                                                                                   |                                        **Referenciar**                                        | `09`                               |
| `test/nuxt/print-report.spec.ts` & `test/e2e/dashboard-and-export.spec.ts` | Cobrem apenas fluxo desktop online e estados básicos                                   | Cobrem também viewports mobile (`320px`, `390×844`), desktop (`1280×800`), offline/outbox e `@media print`                                                                               |                                         **Expandir**                                          | `11` (esta)                        |

---

## 3. Comportamento por Breakpoint (`base`, `sm`, `md`, `lg`, `xl`) e `@media print`

| Faixa / Modo                                    | Layout e Toolbar (`print.vue` / `layouts/print.vue`)                                                                     | Cabeçalho Contábil                                                                                     | Resumo (`1. Resumo`)                                                         | Tabelas (`2. Viagens` e `3. Despesas`)                                                                     |
| :---------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| **`base`** (`320–639px`)                        | `p-4`; toolbar empilhada (`flex-col gap-3`); botões `min-h-11 w-full justify-center`; banner offline fluido sem overflow | `<h1>` em `text-xl`; bloco Competência/RNTRC em `text-left`; `<dl>` em `grid-cols-1`                   | `grid-cols-1` entre `320–399px`; `min-[400px]:grid-cols-2` entre `400–639px` | Rolagem horizontal contida no wrapper `overflow-x-auto`; `whitespace-nowrap` em datas e valores monetários |
| **`sm`** (`>= 640px`)                           | `sm:p-6`; toolbar horizontal (`sm:flex-row sm:items-center sm:justify-between`); botões `sm:w-auto`                      | `<h1>` em `sm:text-2xl`; Competência/RNTRC em `sm:text-right`; `<dl>` em `sm:grid-cols-3`              | `sm:grid-cols-3` (grade `3×2` simétrica)                                     | Wrapper `overflow-x-auto` ativo apenas se o conteúdo exceder a largura                                     |
| **`md`** (`>= 768px`)                           | `md:p-10` no `print-layout`; container `max-w-5xl mx-auto`                                                               | Igual a `sm`                                                                                           | `3×2` (`sm:grid-cols-3`)                                                     | Exibição integral confortável em `max-w-5xl`                                                               |
| **`lg`** (`>= 1024px`) & **`xl`** (`>= 1280px`) | Idêntico ao `md` (`md:p-10`, `max-w-5xl`), preservando 100% do layout desktop atual                                      | Igual a `sm`                                                                                           | `3×2`                                                                        | Sem barra de rolagem horizontal na largura desktop                                                         |
| **`@media print`** (`print:`)                   | `print:min-h-0 print:p-0`; `@page { size: A4; margin: 12mm; }`; toolbar e banner offline ocultos com `print:hidden`      | Força `print:text-2xl`, `print:text-right` e `print:grid-cols-3` mesmo se disparado de viewport mobile | Força `print:grid-cols-3` (nunca imprime em 1 ou 2 colunas)                  | `print:overflow-visible`; `thead { display: table-header-group; }`; linhas com `print:break-inside-avoid`  |

### Garantia de Zero Overflow Global em Smartphone (`320px` e `390px`)

- O wrapper `<div role="region" :aria-labelledby="headingId" class="overflow-x-auto print:overflow-visible">` isola a largura tabular dentro de cada seção, garantindo que `document.documentElement.scrollWidth <= document.documentElement.clientWidth` em toda a rota `/reports/print`.
- Em `base < 400px` (`320px`), `grid-cols-1` no resumo impede que números longos como `R$ 31.700,00 (71,6%)` ou `14.280 km` quebrem layout ou invadam o card vizinho.

---

## 4. Componentes

> **Convenção de importação em `app/pages/reports/print.vue`:** Seguindo o padrão adotado em `app/pages/index.vue` e `app/pages/settings.vue`, os subcomponentes de `app/components/reports/` devem ser importados explicitamente (`import PrintReportSummary from '~/components/reports/PrintReportSummary.vue'`), mantendo tags em `PascalCase` e compatibilidade com `knip` (G6) e `vue-tsc` (G3).

### 4.1 `app/layouts/print.vue` _(Dona: `11-relatorio-impressao`)_

- **Responsabilidade:** Fornecer folha clara (`bg-white text-neutral-900`) isolada do tema escuro `Night Highway` para pré-visualização legível em tela e economia de tinta na impressão A4.
- **Props / Emits:** Sem props/emits; mantém um único elemento raiz `<div data-testid="print-layout">` com `<slot />` centralizado em `max-w-5xl` (conformidade SSR Nuxt 4).
- **Variações responsivas e impressão:**

```html
<!-- Trecho ilustrativo de classes no elemento raiz de app/layouts/print.vue -->
<div
  data-testid="print-layout"
  class="min-h-dvh bg-white p-4 text-neutral-900 sm:p-6 md:p-10 print:min-h-0 print:p-0"
></div>
```

- **Regras `@media print` preservadas no `<style>`:** `@page { size: A4; margin: 12mm; }`, `body { background-color: #ffffff; color: #111827; }`, além de `thead { display: table-header-group; }` e `tr { break-inside: avoid; }` para paginação limpa em relatórios multi-página.
- **Preservação desktop:** Mantém `[data-testid="print-layout"]`, `max-w-5xl`, `md:p-10` e saída A4 idênticas.

### 4.2 `app/pages/reports/print.vue` _(Dona: `11-relatorio-impressao`)_

- **Responsabilidade:** Orquestrar a rota `/reports/print` (`definePageMeta({ layout: 'print' })`), validar `route.query.month` via `competenceMonthSchema`, consumir `usePrintReport(reportMonth)`, renderizar toolbar (`print:hidden`), faixa offline/pendências (`print:hidden`), estados (`loading`, `error`, `empty`) e os 4 subcomponentes em `app/components/reports/`.
- **Tamanho alvo (Gate G4):** Redução de `265` linhas para **`~115–135` linhas** (`< 250`).
- **Variações responsivas da toolbar (`[data-testid="print-toolbar"]`):**
  - Container: `flex flex-col gap-3 border-b border-neutral-200 pb-4 sm:flex-row sm:items-center sm:justify-between print:hidden`.
  - Botões/links (`print-back-settings` e `trigger-print-btn`): `min-h-11 w-full justify-center sm:w-auto` garantindo alvo de toque `>= 44px` no mobile e preservando largura compacta no desktop (`>= sm`).
- **Preservação desktop:** Mantém todos os `data-testid` atuais (`screen-reports-print`, `print-toolbar`, `print-back-settings`, `trigger-print-btn`, `print-loading-state`, `print-error-state`, `print-retry-btn`, `print-empty-state`) e o acionamento de `window.print()`.

### 4.3 `app/components/reports/PrintReportHeader.vue` _(Novo — Dona: `11-relatorio-impressao`)_

- **Responsabilidade:** Exibir cabeçalho institucional (`ESTRADA+ • LIVRO-CAIXA / CARNÊ-LEÃO TAC`), título da competência, número RNTRC e dados cadastrais do motorista/veículo/placas.
- **Contrato ilustrativo (`<= 8` props, sem I/O direto):**

```ts
// Props ilustrativas em app/components/reports/PrintReportHeader.vue
defineProps<{
  month: string
  monthLabel: string
  driverProfile: ReportDriverProfile
}>()
```

- **Variações responsivas e preservação A4:**
  - `<h1>`: `mt-1 font-display text-xl font-bold text-neutral-900 uppercase sm:text-2xl print:text-2xl`.
  - Bloco direito (Competência + RNTRC): `text-left font-mono text-xs text-neutral-700 sm:text-right print:text-right`.
  - Lista `<dl>` de perfil: `mt-4 grid grid-cols-1 gap-2 border-t border-neutral-200 pt-3 text-xs sm:grid-cols-3 print:grid-cols-3`.
  - Preserva `[data-testid="print-report-header"]` e textos exatos verificados em E2E/Nuxt.

### 4.4 `app/components/reports/PrintReportSummary.vue` _(Novo — Dona: `11-relatorio-impressao`)_

- **Responsabilidade:** Renderizar a seção `1. Resumo Operacional e Financeiro` com os 6 cards (`KM RODADOS`, `MÉDIA DIESEL`, `CUSTO MÉDIO / KM`, `FRETES BRUTOS`, `TOTAL DESPESAS`, `SOBRA LÍQUIDA`).
- **Contrato ilustrativo (`<= 8` props, sem I/O direto):**

```ts
// Props ilustrativas em app/components/reports/PrintReportSummary.vue
defineProps<{
  hero: DashboardFullPayload['hero']
  stats: DashboardFullPayload['stats']
}>()
```

- **Variações responsivas e DRY (G5):**
  - Grade dos cards: `grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:grid-cols-3 print:grid-cols-3`.
  - Valores monetários/numéricos formatados por `formatKm`, `formatKmPerLiterFromMilli`, `formatCurrencyFromCents` e `formatPercentPtBr`, usando `tabular-nums` e construindo a lista de 6 itens via `computed` para evitar repetição de markup HTML (Gate G5 `jscpd <= 3%`).
  - Preserva `[data-testid="print-summary-section"]`.

### 4.5 `app/components/reports/PrintTripsTable.vue` _(Novo — Dona: `11-relatorio-impressao`)_

- **Responsabilidade:** Renderizar a seção `2. Viagens Registradas (N)` com mensagem de competência vazia ou tabela contábil completa de viagens.
- **Contrato ilustrativo (`<= 8` props, sem I/O direto):**

```ts
// Props ilustrativas em app/components/reports/PrintTripsTable.vue
defineProps<{
  trips: TripDto[]
}>()
```

- **Variações responsivas e preservação A4:**
  - Envolve `<table data-testid="print-trips-table">` em `<div role="region" aria-labelledby="print-trips-heading" class="overflow-x-auto print:overflow-visible">`.
  - Colunas `DATA`, `NF-E`, `DISTÂNCIA`, `MÉDIA` e `FRETE BRUTO` recebem `whitespace-nowrap` (impedindo quebra no meio de `R$ 18.500,00` ou `15/09/2026`); `ROTA` mantém quebra natural (`min-w-44 sm:min-w-0`).
  - Linhas `<tr>` recebem `print:break-inside-avoid`; cabeçalho usa `<th scope="col">`.

### 4.6 `app/components/reports/PrintExpensesTable.vue` _(Novo — Dona: `11-relatorio-impressao`)_

- **Responsabilidade:** Renderizar a seção `3. Lançamentos de Despesas (N)` com mensagem de competência vazia ou tabela contábil completa de despesas.
- **Contrato ilustrativo (`<= 8` props, sem I/O direto):**

```ts
// Props ilustrativas em app/components/reports/PrintExpensesTable.vue
defineProps<{
  expenses: ExpenseDto[]
}>()
```

- **Variações responsivas e preservação A4:**
  - Envolve `<table data-testid="print-expenses-table">` em `<div role="region" aria-labelledby="print-expenses-heading" class="overflow-x-auto print:overflow-visible">`.
  - Colunas `DATA`, `CATEGORIA`, `PAGAMENTO`, `COMPROVANTE` e `VALOR` recebem `whitespace-nowrap`; `DESCRIÇÃO` usa `min-w-44 sm:min-w-0` com quebra natural; linhas com `print:break-inside-avoid`.

### 4.7 Referências a Componentes/Composables de Outras Specs Donas

- **`AccountingExportCard.vue` (`09-configuracoes.md`):** Mantém o `<NuxtLink :to="{ path: '/reports/print', query: { month } }" data-testid="export-print-pdf-btn">`. Enquanto a exportação CSV server-side fica indisponível sem rede (`09`), o acesso a `/reports/print` permanece habilitado offline para visualizar/imprimir competências em cache.
- **`usePrintReport` (`useDashboard.ts` — `10-painel-principal.md` / `02-offline-sincronizacao.md`):** Evolução detalhada na Seção 6; deve permanecer abaixo de `300` linhas por arquivo `.ts` (G4). Caso a soma de `useDashboard` + `usePrintReport` com suporte offline aproxime `app/composables/useDashboard.ts` de `300` linhas, extrair `app/composables/usePrintReport.ts` e reexportar `usePrintReport` em `useDashboard.ts` para preservar imports existentes.

---

## 5. Estados da Tela

| Estado                        | Condição                                                                                              | Comportamento Visual / UI                                                                                                                                                                                                                                                           | Regra em `@media print`                                                                                                        |
| :---------------------------- | :---------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| **Loading**                   | `pending && !dashboard` _(inclui resolução inicial de fallback no IndexedDB quando cliente sem rede)_ | Exibe `[data-testid="print-loading-state"]` com texto `"Preparando relatório contábil para impressão..."`.                                                                                                                                                                          | Não aplicável (usuário aguarda carga antes de imprimir).                                                                       |
| **Erro**                      | `error && !dashboard` _(falha online sem fallback ou offline sem cache salvo para a competência)_     | Exibe `[data-testid="print-error-state"]` + botão `[data-testid="print-retry-btn"]` (`min-h-11`). Quando `!isOnline`, texto orienta reconectar ou abrir competência já sincronizada.                                                                                                | Botão e bloco de erro são visíveis apenas em tela; caso haja bloqueio sem dados, usuário não imprime relatório vazio enganoso. |
| **Vazio (global)**            | `!dashboard && !pending && !error`                                                                    | Exibe `[data-testid="print-empty-state"]`: `"Nenhum dado disponível para emissão do relatório."`.                                                                                                                                                                                   | Mantido idêntico ao atual.                                                                                                     |
| **Vazio (seções)**            | `dashboard` carregado com `trips.length === 0` e/ou `expenses.length === 0`                           | Renderiza cabeçalho e resumo zerados (`0 km`, `R$ 0,00`) + mensagens por seção (`"Nenhuma viagem registrada nesta competência."` / `"Nenhuma despesa registrada nesta competência."`).                                                                                              | Imprime relatório mensal zerado normalmente (comprovando ausência de movimentação na competência).                             |
| **Offline (com cache)**       | `isOfflineFallback === true && dashboard !== null`                                                    | Hidrata `dashboard`, `trips` e `expenses` via `readCache` + projeção da `outbox`; exibe faixa discreta `[data-testid="print-offline-banner"]` em tom neutro/informativo indicando leitura local offline.                                                                            | **`print:hidden`** — faixa discreta é 100% ocultada na impressão/PDF.                                                          |
| **Pendente de Sincronização** | `unsyncedCount > 0 && conflictCount === 0`                                                            | Exibe faixa discreta `[data-testid="print-offline-banner"]` em tom âmbar claro (`border-amber-300 bg-amber-50 text-amber-950`) alertando que há `N` lançamento(s) local(is) ainda não sincronizado(s) incluído(s) como prévia no relatório, com link para `/settings#offline-sync`. | **`print:hidden`** — nunca aparece na folha A4 impressa.                                                                       |
| **Conflito (`409`)**          | `conflictCount > 0`                                                                                   | Faixa `[data-testid="print-offline-banner"]` assume tom de alerta (`border-red-300 bg-red-50 text-red-900`) informando `N` conflito(s) pendente(s) que podem divergir do servidor e link direto para resolução em `/settings#offline-sync` (`min-h-11` no mobile).                  | **`print:hidden`** — nunca aparece na folha A4 impressa.                                                                       |

---

## 6. Formulários e Offline

### 6.1 Formulários e Schemas Zod

- A rota `/reports/print` é **estritamente somente leitura** (não possui formulários, `<input>`, `<select>`, `<textarea>` nem mutações de envio).
- A única entrada aceita é a query string `?month=YYYY-MM`, validada com `competenceMonthSchema` (`#shared/schemas/common.schema`). Em caso de parâmetro ausente ou inválido, faz fallback determinístico para `selectedMonth` de `useCompetencePeriod()`.
- **Schemas compartilhados reutilizados (sem declarar `z.object(` fora de `shared/schemas/`):**
  - `competenceMonthSchema` (`#shared/schemas/common.schema`)
  - `dashboardFullPayloadSchema` e `dashboardApiResponseSchema` (`#shared/schemas/report.schema`)
  - `tripDtoSchema` e `tripListResponseSchema` (`#shared/schemas/trip.schema`)
  - `expenseDtoSchema` e `expenseListSummarySchema` (`#shared/schemas/expense.schema`)
  - `outboxItemSchema` (`#shared/schemas/sync.schema`, spec `02`)

### 6.2 Evolução de `usePrintReport` para Offline-First e Overlay da Outbox

```ts
// Assinatura ilustrativa estendida de PrintReportState (compatível 100% com a interface atual)
export interface PrintReportState {
  dashboard: ComputedRef<DashboardFullPayload | null>
  trips: ComputedRef<TripDto[]>
  expenses: ComputedRef<ExpenseDto[]>
  pending: ComputedRef<boolean>
  error: ComputedRef<NuxtError<unknown> | undefined>
  isOfflineFallback: ComputedRef<boolean>
  unsyncedCount: ComputedRef<number>
  errorCount: ComputedRef<number>
  conflictCount: ComputedRef<number>
  refresh: () => Promise<void>
}
```

Regras operacionais de `usePrintReport(reportMonth)`:

1. **Leitura online + aquecimento do cache (`readCache`):**
   - Preserva as 3 chamadas `useApiFetch` com chaves `'print-report-summary'`, `'print-report-trips'` e `'print-report-expenses'`.
   - Quando online com retorno válido e `driverId` ativo em `useAuthSession`, grava no `readCache` do IndexedDB (`useOfflineStorage`) as entradas escopadas por motorista e competência (`dashboard`, `trips`, `expenses`), permitindo acesso posterior sem rede.
2. **Fallback offline (`readCache`):**
   - No cliente (`onMounted` / `watch` reativo a `reportMonth` e `isOnline`), se `!isOnline.value` ou se houver falha de rede sem resposta HTTP válida, consulta o `readCache` do `driverId` ativo para `reportMonth.value`.
   - **Preservação de erro real online (regressão zero em `print-report.spec.ts`):** Quando `isOnline.value === true` e a API devolve erro HTTP de servidor (ex.: `500` em ambiente sem cache local gravado), não existe fallback sintético e `error` permanece ativo para renderizar `print-error-state`.
   - Se `!isOnline.value` e os dados da competência existirem no `readCache`, popula o estado local com `isOfflineFallback = true` e suprime `print-error-state`.
3. **Projeção otimista da Outbox (`useOfflineOutbox`):**
   - Filtra itens da `outbox` do `driverId` ativo com status `pendente`, `sincronizando`, `erro` ou `conflito` pertencentes a `reportMonth.value` (`tripDate` ou `expenseDate` iniciando por `YYYY-MM`).
   - Invoca a mesma camada pura de projeção otimista compartilhada com `10-painel-principal.md` (em `app/utils/`, sem duplicação — Gate G5):
     - Aplica criações (`localTempId < 0`), edições e exclusões de **Viagens** sobre `trips`.
     - Aplica criações, edições e exclusões de **Despesas** manuais **e** gera/atualiza/remove virtualmente as despesas vinculadas (`combustivel` e `pedagio`) derivadas de viagens na outbox (regra §3.3 da spec `02`).
     - Recalcula os indicadores do resumo (`kmDriven`, `dieselAverage`, `hero.costPerKmReais`, `fuel`, `tolls`, `tireShop`, `maintenance`, `food`, `netMargin`) no `dashboard` exibido.
   - Mesmo quando o motorista estiver **online**, caso ainda existam itens na `outbox` em `pendente`/`sincronizando`/`erro`/`conflito` para `reportMonth.value`, a projeção + faixa discreta `[data-testid="print-offline-banner"]` refletem imediatamente esses lançamentos até a conclusão da sincronização.
4. **Reconciliação após sincronização:**
   - Ao concluir a drenagem da outbox com sucesso (redução de pendências para `0` enquanto online), dispara `refresh()` de `usePrintReport` para substituir `localTempId`s negativos e exibir os valores consolidados pelo SQLite no servidor.

---

## 7. Biometria

- **Ocorrências no protótipo (`estrada-plus-prototype.html`):** Nenhuma (a tela `/reports/print` não existe no protótipo).
- **Ocorrências no código atual (`print.vue`, `layouts/print.vue`, `AccountingExportCard.vue`):** Nenhuma.
- **Decisão adotada:** Não aplicável. Nenhuma interface ou fluxo biométrico existe ou será introduzido nesta rota, em alinhamento integral à decisão transversal da spec `00-overview.md` (§7.1).

---

## 8. Acessibilidade e Desempenho

- **Contraste e legibilidade (`WCAG AA >= 4.5:1`):**
  - Conteúdo principal mantém `bg-white` + `text-neutral-900` (`#111827`) e subtítulos no mínimo em `text-neutral-600` (`#525252`, contraste `~7.5:1` sobre branco).
  - Faixa `[data-testid="print-offline-banner"]` utiliza cores claras de alto contraste (`bg-amber-50 text-amber-950` / `bg-red-50 text-red-900`) — nunca reutiliza tokens escuros do tema `Night Highway` sobre a folha branca.
- **Teclado, foco e alvos de toque (`vuejs-accessibility`):**
  - Controles interativos (`print-back-settings`, `trigger-print-btn`, `print-retry-btn`, link de conflitos no banner) possuem altura mínima `min-h-11` (`>= 44px`) em `< sm`, tipo explícito (`type="button"` nos `<button>`) e anel de foco `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900`.
  - Tabelas preservam `<th scope="col">` em todas as colunas e associam região rolável via `role="region"` + `:aria-labelledby` (evitando `tabindex="0"` em `<div>` sem role, que violaria `vuejs-accessibility/no-noninteractive-tabindex` no Gate G2).
- **Anti-zoom iOS Safari (`text-base sm:text-sm`):**
  - Não há `<input>`, `<select>` ou `<textarea>` nesta rota; portanto não há risco de zoom involuntário ao focar campos. Caso futuramente sejam adicionados controles de filtro na toolbar, deverão usar `text-base sm:text-sm`.
- **Desempenho e paginação de impressão A4:**
  - Nenhuma dependência externa de geração de PDF no cliente (zero impacto em bundle — §7 da Constituição); impressão utiliza exclusivamente CSS `@media print` + `window.print()`.
  - `thead { display: table-header-group; }` e `print:break-inside-avoid` nos `<tr>` garantem que relatórios extensos (dezenas ou centenas de lançamentos) repitam o cabeçalho da tabela nas quebras de página A4 sem cortar linhas ao meio.
  - Listas com formatação pura via `Intl.NumberFormat` reutilizam singletons pré-alocados em `app/utils/formatters.ts` e `app/utils/dashboard.ts`.

---

## 9. Estratégia de Testes

### 9.1 Testes Nuxt / Componentes (`test/nuxt/print-report.spec.ts`)

1. **Preservação dos casos existentes:** manter integralmente os testes de `AccountingExportCard`, `PrintLayout`, estados `error`, `ok`, `empty` e chamada única de `window.print()`.
2. **Subcomponentes extraídos (`app/components/reports/`):**
   - `PrintReportHeader.vue`: validar `text-xl sm:text-2xl print:text-2xl`, `text-left sm:text-right print:text-right` e `grid-cols-1 ... sm:grid-cols-3 print:grid-cols-3`.
   - `PrintReportSummary.vue`: validar os 6 cards contábeis, formatação `pt-BR` e classes `grid-cols-1 min-[400px]:grid-cols-2 sm:grid-cols-3 print:grid-cols-3`.
   - `PrintTripsTable.vue` e `PrintExpensesTable.vue`: validar presença de `overflow-x-auto print:overflow-visible`, `whitespace-nowrap` em datas/valores e estado vazio por seção.
3. **`usePrintReport` offline + outbox (`fake-indexeddb` / mock de storage/network):**
   - Online com sucesso grava snapshot no `readCache`.
   - Offline (`isOnline = false`) com `readCache` preenchido hidrata `dashboard`, `trips`, `expenses`, ativa `isOfflineFallback` e renderiza `[data-testid="print-offline-banner"]` com classe `print:hidden` (sem exibir `print-error-state`).
   - Com itens `pendente` e `conflito` na outbox da competência, aplica projeção otimista nos totais/tabelas e exibe alerta correspondente na faixa `print:hidden`.
   - Offline sem `readCache` para o mês selecionado mantém exibição de `[data-testid="print-error-state"]`.

### 9.2 Testes E2E (`test/e2e/dashboard-and-export.spec.ts` ou suíte E2E responsiva/offline)

1. **Desktop (`1280×800`):** executar o fluxo completo `/settings` → `/reports/print?month=2026-09`, validando todos os `data-testid` atuais sem regressão visual ou funcional.
2. **Mobile (`390×844` e `320×568`):**
   - Verificar `scrollWidth <= clientWidth` no `document.documentElement` mesmo quando a tabela contém descrições/rotas extensas (scroll horizontal isolado no wrapper `overflow-x-auto`).
   - Verificar bounding box `height >= 44` nos botões `print-back-settings` e `trigger-print-btn`, com `trigger-print-btn` posicionado abaixo de `print-back-settings` (`boxPrint.y > boxBack.y`) e largura total em `< 640px`.
3. **Offline + Outbox (`context.setOffline(true)`):**
   - Acessar `/`, `/trips` ou `/reports/print` online para aquecer o `readCache`, desconectar a rede (`setOffline(true)`), registrar uma viagem/despesa offline na outbox, navegar até `/reports/print?month=2026-09` e confirmar exibição dos dados projetados + `[data-testid="print-offline-banner"]`.
4. **Verificação `@media print` (`page.emulateMedia({ media: 'print' })`):**
   - Confirmar que `[data-testid="print-toolbar"]` e `[data-testid="print-offline-banner"]` ficam ocultos (`not.toBeVisible()`).
   - Confirmar que a grade de resumo computa 3 colunas (`gridTemplateColumns` com 3 trilhas) e os wrappers das tabelas computam `overflow: visible` para A4.

---

## 10. Gates da CONSTITUTION Aplicáveis (G1–G14)

| Gate          | Comando / Ferramenta                       | Impacto e Exigência Específica em `11-relatorio-impressao`                                                                                                                                                                                                                                                     |
| :------------ | :----------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **G1**        | `npm run format:check`                     | Ordem Prettier de classes Tailwind nos 4 subcomponentes, `print.vue` e `layouts/print.vue`.                                                                                                                                                                                                                    |
| **G2**        | `npm run lint` (`--max-warnings 0`)        | `better-tailwindcss` valida todas as classes (`min-h-dvh`, `min-[400px]:grid-cols-2`, `print:*`, `min-h-11`); `vuejs-accessibility` valida `<th scope="col">`, `aria-label` e `role="region"` sem `tabindex` em elemento não interativo; `vue/define-props-declaration` type-based.                            |
| **G3**        | `npm run typecheck`                        | `vue-tsc` com `strict: true`, `noUncheckedIndexedAccess: true` e `exactOptionalPropertyTypes: true`; tipos derivados de `#shared/schemas/` e assinatura explícita de `PrintReportState`.                                                                                                                       |
| **G4**        | ESLint `max-lines` / complexidade          | **Obrigatório:** reduzir `app/pages/reports/print.vue` de **`265` linhas** para `<= 250` (`~115–135`) extraindo `app/components/reports/*.vue` (`<= 90` linhas cada); manter `.ts` `<= 300` linhas (extraindo `usePrintReport.ts` se necessário), funções `<= 50` linhas, complexidade `<= 10` e props `<= 8`. |
| **G5**        | `npm run dup:check` (`jscpd <= 3%`)        | Reusar helpers puros de projeção otimista da spec `10`/`02` em `app/utils/` e estruturar os 6 cards de `PrintReportSummary.vue` por array `computed` em vez de blocos HTML repetidos.                                                                                                                          |
| **G6**        | `npm run unused:check` (`knip`)            | Garantir que todos os subcomponentes em `app/components/reports/` e eventuais reexports em `useDashboard.ts` sejam efetivamente importados.                                                                                                                                                                    |
| **G7 / G8**   | `npm run deps:check` & `npm run test:arch` | Componentes em `app/components/reports/` não podem importar `$fetch`, `useFetch`, `useAsyncData` ou `useApiFetch`; proibido `z.object(` fora de `shared/schemas/`.                                                                                                                                             |
| **G9**        | `npm run test:coverage`                    | Cobertura `>= 90%` em linhas e branches de todo código novo/alterado (`PrintReport*.vue`, `print.vue`, `layouts/print.vue`, `usePrintReport`).                                                                                                                                                                 |
| **G10**       | `npm run build`                            | Build Nuxt 4 + precache/routing PWA da rota `/reports/print` sem erros ou warnings relevantes.                                                                                                                                                                                                                 |
| **G11 / G12** | `audit:check` & `secrets:check`            | Nenhuma nova dependência npm introduzida nesta spec; zero tokens/segredos nos arquivos ou testes.                                                                                                                                                                                                              |
| **G13**       | `npm run test:e2e`                         | Suíte Playwright verde em `1280×800`, `390×844`, `setOffline(true)` e `emulateMedia({ media: 'print' })`.                                                                                                                                                                                                      |
| **G14**       | `npm run test:load:smoke`                  | Não aplicável diretamente se não houver alteração em endpoints Nitro fora da spec `02`.                                                                                                                                                                                                                        |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### Critérios de Aceite

- [ ] `app/pages/reports/print.vue` refatorada com extração de `PrintReportHeader.vue`, `PrintReportSummary.vue`, `PrintTripsTable.vue` e `PrintExpensesTable.vue` em `app/components/reports/`, mantendo todos os SFCs `.vue` abaixo de `250` linhas (Gate G4).
- [ ] Zero overflow horizontal global (`scrollWidth <= clientWidth`) em `320px`, `390px`, `768px`, `1024px` e `1280px`; tabelas extensas rolam exclusivamente dentro do wrapper `overflow-x-auto`.
- [ ] Pré-visualização mobile aplica `p-4 sm:p-6 md:p-10`, toolbar `w-full sm:w-auto` com botões `min-h-11`, cabeçalho `text-left sm:text-right` e `text-xl sm:text-2xl`, resumo `grid-cols-1 min-[400px]:grid-cols-2 sm:grid-cols-3` e `whitespace-nowrap` em datas e valores monetários.
- [ ] Saída `@media print` A4 (`@page { size: A4; margin: 12mm; }`, `print:p-0`, `print:text-right`, `print:text-2xl`, `print:grid-cols-3`, `print:overflow-visible` e ocultação de toolbar/banner com `print:hidden`) 100% preservada sem regressão no desktop.
- [ ] `usePrintReport` hidrata `dashboard`, `trips` e `expenses` a partir do `readCache` no IndexedDB quando offline, aplica projeção otimista da `outbox` para a competência e exibe `[data-testid="print-offline-banner"]` (`print:hidden`) quando offline ou houver pendências/conflitos.
- [ ] Todos os `data-testid` e testes preexistentes (`test/nuxt/print-report.spec.ts` e `test/e2e/dashboard-and-export.spec.ts`) mantidos verdes, somados a novos testes mobile, offline e `emulateMedia({ media: 'print' })` com cobertura `>= 90%` e `npm run quality` passando.

### Dependências de Outras Specs

- [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md): `min-h-dvh`, escala padrão de breakpoints Tailwind v4 e padrão de alvos de toque `min-h-11`.
- [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md): `useNetworkStatus`, `useOfflineStorage` (`readCache` por `driverId`), `useOfflineOutbox` (`outbox`), `shared/schemas/sync.schema.ts` e caching `NetworkFirst` da rota `/reports/print`.
- [`09-configuracoes.md`](./09-configuracoes.md): manutenção do acesso a `/reports/print?month=YYYY-MM` em `AccountingExportCard.vue` mesmo quando offline.
- [`10-painel-principal.md`](./10-painel-principal.md): funções puras compartilhadas de projeção otimista sobre `readCache` (`DashboardFullPayload`, `trips`, `expenses`) para evitar duplicação (G5).

### Pontos em Aberto

1. **Validação de `min-[400px]:grid-cols-2` no Gate G2:** confirmar durante a implementação que `eslint-plugin-better-tailwindcss` aceita a variante arbitrária `min-[400px]:grid-cols-2` sem warnings na versão instalada.
2. **Cache parcial da competência offline:** definir se, caso o motorista nunca tenha aberto `/reports/print` online mas possua `dashboard` (de `/`), `trips` (de `/trips`) ou `expenses` (de `/expenses`) em `readCache` para o mês, `usePrintReport` consolida os recursos disponíveis com perfil de `driver:${id}:settings` ou exige abertura prévia da competência completa antes de liberar impressão parcial.
3. **Impressão em browsers mobile (`390×844`):** validar via E2E/dispositivo real que `window.print()` acionado em viewport estreita aplica corretamente `print:grid-cols-3` e `print:overflow-visible` dentro da folha A4 (`12mm`).

---

## 12. Sugestões Futuras (Fora do Escopo Atual)

1. **Seletor direto de competência na toolbar de `/reports/print`:** permitir alternar o mês sem retornar a `/settings` (não incluído para manter fidelidade ao escopo atual da rota e ao `09-configuracoes.md`).
2. **Exibição de comprovantes fotográficos anexados no relatório contábil:** dependente da evolução futura de upload/anexo de cupons fiscais mencionada em `00-overview.md` (§9.2).
3. **Geração direta de arquivo `.pdf` offline no cliente:** descartada nesta etapa para não adicionar dependências pesadas de PDF ao bundle (§7 da Constituição), utilizando o motor nativo de impressão A4 do navegador/SO.
