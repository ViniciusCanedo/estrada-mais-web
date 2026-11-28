# 07 — Especificação de Tela: Viagens (`/trips`, Criação e Edição)

> **Dona de:** `app/pages/trips.vue`, `app/components/trips/TripFormModal.vue`, `app/components/trips/TripFormBody.vue` _(novo — extração obrigatória §4.1)_, `app/components/trips/TripOdometerBox.vue`, `app/components/trips/TripTelematicsPreview.vue`, `app/components/trips/TripDeleteModal.vue`, `app/components/trips/TripsFilterBar.vue`, `app/components/trips/TripsDataTable.vue` (`>= md`), `app/components/trips/TripsMobileList.vue` _(novo, `< md`)_, `app/composables/useTrips.ts` e `app/utils/trips.ts` _(novo — helpers puros de projeção/filtro offline)_.
> **Consome de outras specs:** `AppResponsiveOverlay.vue`, `AppUnitInput.vue`, `AppRoadDivider.vue`, shell `default.vue`, `AppMobileTopBar.vue` e `AppMobileBottomNav.vue` ([`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md)); `ItemSyncBadge.vue`, `TelemetrySyncBadge.vue`, `useNetworkStatus.ts`, `useOfflineStorage.ts`, `useOfflineOutbox.ts` e `shared/schemas/sync.schema.ts` ([`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md)).
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (`L796–928` Tela 5 · `L1022–1115` Tela 7 · `L1214–1296` Tela 9)
> **Referência Desktop:** [app/pages/trips.vue](../../app/pages/trips.vue) e suítes [test/nuxt/trips-page.spec.ts](../../test/nuxt/trips-page.spec.ts), [test/nuxt/trip-modal.spec.ts](../../test/nuxt/trip-modal.spec.ts), [test/e2e/trips.spec.ts](../../test/e2e/trips.spec.ts)

---

## 1. Visão Geral

O módulo de **Viagens** concentra a operação central do motorista autônomo no Estrada+: consultar o histórico com filtros e telemetria calculada (`km/L`, distância e custo/km), registrar novas viagens com cálculo em tempo real e editar ou excluir lançamentos existentes — **tanto online quanto sem sinal na rodovia**.

No protótipo mobile (`estrada-plus-prototype.html`), esse fluxo é distribuído em três telas:

1. **Tela 5 — Lançar Viagem (`L796–928`):** formulário ergonômico de uma mão com odômetros e "Tacógrafo Virtual" recalculado ao vivo (`updateTripCalc`, `L390–408`).
2. **Tela 7 — Histórico de Viagens (`L1022–1115`):** lista vertical de cards com divisor rodoviário, filtros e botão `+ Nova`.
3. **Tela 9 — Detalhe & Edição (`L1214–1296`):** tela de edição aberta ao tocar em um card, exibindo indicador de sincronização local (`"Gravado localmente • Sincronizado"`) e ação secundária destrutiva (`"Excluir Viagem"`).

### Mapeamento Protótipo × Implementação Nuxt 4 (Sem Novas Rotas)

| Origem no Protótipo               | Faixa de Linhas | Destino no Nuxt 4                                                                         | Comportamento por Viewport                                                                       |
| :-------------------------------- | :-------------: | :---------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------- |
| **Tela 5 (Lançar Viagem)**        |   `L796–928`    | `TripFormModal.vue` + `TripFormBody.vue` (via `useGlobalModals` em `layouts/default.vue`) | `< md`: `UDrawer` bottom sheet quase tela cheia; `>= md`: `UModal` (`max-w-2xl`)                 |
| **Tela 7 (Histórico de Viagens)** |  `L1022–1115`   | `app/pages/trips.vue` (`/trips`)                                                          | `< md`: `TripsFilterBar` + `TripsMobileList`; `>= md`: `TripsFilterBar` + `TripsDataTable`       |
| **Tela 9 (Detalhe & Edição)**     |  `L1214–1296`   | `TripFormModal.vue` (`editingTrip !== null`) + `TripDeleteModal.vue`                      | `< md`: mesmo `UDrawer` com status de sync + botão destrutivo no rodapé; `>= md`: `UModal` atual |

**Decisão estrutural:** Não serão criadas rotas `/trips/new` nem `/trips/[id]`. O acionamento global via `useTripModalState()` (`useGlobalModals`) preserva a abertura rápida a partir da `AppTopBar` (`>= lg`), dos CTAs do Dashboard (`10-painel-principal.md`) e da própria página `/trips`.

---

## 2. Estado Atual × Alvo

| Artefato                                | Situação Atual                                                                                  | Alvo da Especificação                                                                                                                                                          |         Ação          |
| :-------------------------------------- | :---------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------: |
| `app/pages/trips.vue` (`185` L)         | Renderiza sempre `TripsDataTable` (`>= md` implícito); cabeçalho único; `TripDeleteModal` local | Alterna `TripsMobileList` (`md:hidden`) e `TripsDataTable` (`hidden md:block`); exibe cabeçalho adaptado ao `< lg`; preserva `TripDeleteModal` para ações da lista             |      **Adaptar**      |
| `TripFormModal.vue` (`262` L)           | **Viola §4.1 (`> 250` L)**; usa `UModal` fixo; sem status de sync nem botão excluir mobile      | Reduzido a casca `<= 160` L sobre `AppResponsiveOverlay` (`UDrawer` `< md` / `UModal` `>= md`), com status de sync e botão destrutivo em edição mobile                         | **Adaptar + Extrair** |
| `TripFormBody.vue` _(novo)_             | Inexistente (campos embutidos em `TripFormModal.vue`)                                           | Extraído para conter `<UForm :schema="tripPayloadSchema">`, campos estruturados e `<TripOdometerBox>` (`<= 170` L)                                                             |  **Criar (Extrair)**  |
| `TripOdometerBox.vue` (`89` L)          | `grid-cols-1 md:grid-cols-4`, inputs sem `inputmode` e com `text-sm` padrão                     | `grid-cols-2 md:grid-cols-4`, `inputmode="numeric"` (odômetros) e `"decimal"` (litros/custo), `text-base sm:text-sm` e `min-h-12 sm:min-h-10`                                  |      **Adaptar**      |
| `TripTelematicsPreview.vue` (`87` L)    | Exibe 2 blocos (`KM Rodados` e `Consumo Médio`)                                                 | Preserva `trip-live-distance` e `trip-live-efficiency`; adiciona 3º bloco `Custo / KM` (`trip-live-cost-per-km`) inspirado no Tacógrafo Virtual (`L893–915`)                   |      **Adaptar**      |
| `TripDeleteModal.vue` (`70` L)          | Usa `UModal` fixo com botões padrão                                                             | Usa `AppResponsiveOverlay` (`tone="danger"`, `desktop-size="md"`) para abrir como bottom sheet `< md` e `UModal` `>= md`, com botões `min-h-11`                                |      **Adaptar**      |
| `TripsFilterBar.vue` (`156` L)          | Busca `w-64 text-xs`, UFs em `flex-wrap`, sem ordenação mobile                                  | Busca `w-full sm:w-64 text-base sm:text-xs`, faixa UF `overflow-x-auto flex-nowrap` (`min-h-11`), botão `+ Nova` `w-full sm:w-auto min-h-11`, seletor de ordenação `md:hidden` |      **Adaptar**      |
| `TripsDataTable.vue` (`203` L)          | Tabela horizontal `overflow-x-auto` exibida em qualquer largura                                 | Mantida **100% intacta** para `>= md` (`hidden md:block`), acrescentando apenas `ItemSyncBadge` opcional quando houver pendência/erro/conflito                                 | **Adaptar (Mínimo)**  |
| `TripsMobileList.vue` _(novo)_          | Inexistente                                                                                     | Lista de cards empilhados (`md:hidden`) estilo Tela 7 + card resumo consolidado + `ItemSyncBadge` + toque para editar e ações `>= 44 px`                                       |       **Criar**       |
| `app/composables/useTrips.ts` (`215` L) | Somente online (`useApiFetch` + `$fetch`); sem `readCache`, `outbox` nem filtro local           | Integra `readCache`, `useOfflineOutbox`, coalescência, projeção otimista (viagens + despesas vinculadas virtuais), filtro/ordenação offline e conflito `409`                   |      **Adaptar**      |
| `app/utils/trips.ts` _(novo)_           | Sem módulo puro dedicado                                                                        | Concentra `buildInitialTripDraft`, `projectTripsState`, `filterAndSortTripsOffline`, `projectTripLinkedExpensesFromOutbox` (`<= 250` L)                                        |  **Criar (Extrair)**  |
| `app/layouts/default.vue` (`164` L)     | Monta `TripFormModal` sem prop `syncStatus` nem fluxo de exclusão a partir do modal             | Passa `syncStatus` da outbox e `deleting` para `TripFormModal`, tratando evento `@delete` via `TripDeleteModal` dedicado ao modal                                              | **Adaptar (Spec 01)** |

---

## 3. Comportamento por Breakpoint (`base`, `sm`, `md`, `lg`, `xl`)

| Breakpoint               | Shell e Cabeçalho (`/trips`)                                                                                    | Barra de Filtros (`TripsFilterBar`)                                                                                                                                                                                                  | Listagem de Viagens                                                                                                                      | Overlay de Criação / Edição / Exclusão                                                                                                                                                                           |
| :----------------------- | :-------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`base`** (`320–639px`) | `AppMobileTopBar` + `AppMobileBottomNav` (`01`); título `<h1>` `text-2xl` + subtítulo enxuto; `p-4` via layout  | Busca `w-full` (`min-h-11`, `text-base`); select período `w-full` + select/direção ordenação (`md:hidden`) em 2 colunas; chips UF em faixa única `overflow-x-auto flex-nowrap` (`min-h-11`); botão `+ Nova Viagem` `w-full min-h-11` | `TripsMobileList` (`md:hidden`): card resumo consolidado no topo + cards empilhados 1 coluna (`space-y-3`)                               | `UDrawer` (`direction="bottom"`, `max-h-[94dvh]`) via `AppResponsiveOverlay`; campos 1 col (`sm:grid-cols-2` em data/NF-e para caber em `320px`); `TripOdometerBox` `grid-cols-2`; rodapé sticky (`h-12`/`h-14`) |
| **`sm`** (`>= 640px`)    | Mesmo shell mobile; cabeçalho e espaçamentos confortáveis                                                       | Busca `sm:w-64`, controles de filtro e `+ Nova Viagem` passam a quebrar lado a lado (`sm:flex-row` / `flex-wrap`), fontes reduzem para `sm:text-xs`                                                                                  | `TripsMobileList` mantém cards com melhor aproveitamento horizontal; `TripTelematicsPreview` em `sm:grid-cols-3`                         | `UDrawer` até `767px`; dentro do body `Data` + `NF-e` em `sm:grid-cols-2` e `Carga`/`Frete`/`Pedágio` em `sm:grid-cols-2`                                                                                        |
| **`md`** (`>= 768px`)    | Ainda usa `AppMobileTopBar` + `AppMobileBottomNav` até `1023px`, mas área principal já comporta largura tabular | Oculta seletor de ordenação mobile (`md:hidden`), chips UF voltam a `md:flex-wrap` compactos (`md:min-h-0 md:px-2 md:py-0.5`), `sm:text-xs`                                                                                          | **`TripsMobileList` oculta (`md:hidden`); `TripsDataTable` visível (`hidden md:block`)** com ordenação no `<thead>` e `<tfoot>` completo | **`AppResponsiveOverlay` alterna para `UModal`** (`max-w-2xl` para formulário, `max-w-md` para exclusão); body em `md:grid-cols-2` / `md:grid-cols-3` / `TripOdometerBox` `md:grid-cols-4`                       |
| **`lg`** (`>= 1024px`)   | **`AppSidebar` fixa + `AppTopBar` (`01`)**; `<h1>` `lg:text-3xl`; `p-8` no `<main>`                             | Layout desktop idêntico ao atual (`flex-wrap items-center justify-between gap-4`)                                                                                                                                                    | `TripsDataTable` completa sem alterações visuais; botões editar/excluir preservados                                                      | `UModal` centrado com `max-w-2xl`; botão `Excluir Viagem` interno ao drawer oculto (`md:hidden`)                                                                                                                 |
| **`xl`** (`>= 1280px`)   | Idêntico ao `lg` com folga horizontal sem barras de rolagem internas na tabela                                  | Idêntico ao `lg`                                                                                                                                                                                                                     | Idêntico ao `lg` (10 colunas sem truncamento)                                                                                            | Idêntico ao `lg`                                                                                                                                                                                                 |

> **Nota para `320px` (Largura Mínima):** No protótipo (`390px`), `Data` e `Nota Fiscal` dividem `grid-cols-2` (`L818`). A `320px`, um `<input type="date">` com `font-size: 16px` (`text-base` anti-zoom iOS) não cabe em `136px` sem truncar o seletor nativo. Por isso, o par `tripDate` + `invoiceNumber` usa `grid-cols-1 gap-3 sm:grid-cols-2` — garantindo zero corte em `320px` e layout em duas colunas a partir de `sm`.

---

## 4. Componentes

### 4.1 `app/pages/trips.vue` _(Dona — Adaptar)_

- **Responsabilidade:** Compor a página `/trips` conectando `useTrips()` e `useCompetencePeriod()` com `TripsFilterBar`, os estados de carregamento/erro/vazio, a alternância responsiva `TripsMobileList` / `TripsDataTable` e o `TripDeleteModal` acionado pelas ações da listagem.
- **Mudanças sem quebrar desktop:**
  - Mantém `data-testid="screen-trips"`, `trips-loading-state`, `trips-error-state`, `trips-retry-btn`, `trips-empty-state`, `trips-clear-filters-btn`, `trips-empty-new-btn` e `<h1>Viagens Registradas</h1>` (exigido por `test/nuxt/trips-page.spec.ts` L202).
  - Passa `v-model:sort-by="sortBy"` e `v-model:sort-dir="sortDir"` para `TripsFilterBar` e `syncStatusByTripId` para `TripsDataTable` e `TripsMobileList`.
  - Quando `trips.length > 0`, renderiza lado a lado no template `<TripsMobileList ... />` (`md:hidden`) e `<TripsDataTable ... />` (`hidden md:block`), sem `v-if` dependente de `window.innerWidth` (SSR hydration-safe).
  - Preserva `TripDeleteModal` local na página para manter `test/nuxt/trips-page.spec.ts` funcional quando `TripsPage` é montada isoladamente sem `DefaultLayout`.

### 4.2 `TripFormModal.vue` _(Dona — Adaptar + Extrair para `<= 160` linhas)_

- **Responsabilidade:** Casca responsiva do fluxo de Criação (Tela 5) e Edição (Tela 9) de viagem, orquestrando `AppResponsiveOverlay`, o cabeçalho de status offline/sync em modo edição, o formulário extraído `TripFormBody`, o rodapé sticky de ações e a confirmação interna de exclusão mobile.
- **Props / Model / Emits (8 entradas no total, respeitando §4.1):**
  ```ts
  // Assinatura ilustrativa — app/components/trips/TripFormModal.vue
  const open = defineModel<boolean>('open', { default: false })
  defineProps<{
    editingTrip?: TripDto | null
    defaultMonth?: string
    saving?: boolean
    deleting?: boolean
    errorMessage?: string | null
    syncStatus?: OutboxStatus | null
    portal?: boolean
  }>()
  const emit = defineEmits<{
    submit: [payload: TripPayloadInput]
    delete: [trip: TripDto]
    close: []
  }>()
  ```
- **Composição e regras chave:**
  - Usa `<AppResponsiveOverlay v-model:open="open" :title="modalTitle" :description="modalSubtitle" tone="amber" desktop-size="2xl" :portal="portal">`.
  - **Indicador de sync em modo edição (`< md`):** no topo do corpo ou subtítulo do drawer quando `isEditing`, exibe faixa compacta com `ItemSyncBadge` + texto descritivo (`"Gravado localmente • Sincronizado"` quando `syncStatus === null`, `"Gravado localmente • Pendente"` quando `'pendente'`, `"Sincronizando..."`, `"Erro ao sincronizar"` ou `"Conflito de versão"`).
  - **Submissão segura em `UModal`/`UDrawer` e `happy-dom`:** `TripFormBody` fica no slot `#default` e expõe `submitForm()` (que aciona `uFormRef.value?.submit()`). O botão `trip-modal-submit-btn` no slot `#footer` dispara `formBodyRef.value?.submitForm()`, enquanto um botão submit nativo oculto dentro de `<UForm>` garante submissão via tecla `Enter` e compatibilidade com `wrapper.find('form').trigger('submit')` em `test/nuxt/trip-modal.spec.ts`.
  - **Botão destrutivo no rodapé mobile (`Tela 9`, `< md`):** quando `isEditing` é verdadeiro, o slot `#footer` exibe `md:hidden` abaixo de `Salvar Alterações` o botão secundário destrutivo `"Excluir Viagem"` (`data-testid="trip-modal-delete-btn"`, `h-12 w-full border border-highway-red/60 text-highway-red`), que abre `TripDeleteModal` interno (`isDeleteConfirmOpen = true`) sem perder os dados preenchidos caso o motorista cancele, e emite `delete(editingTrip)` ao confirmar.
  - **Preservação desktop (`>= md`):** `AppResponsiveOverlay` renderiza `UModal` `max-w-2xl`, `title` continua `'Registrar Nova Viagem'` / `'Editar Viagem'`, `data-testid="trip-modal-cancel-btn"` e `data-testid="trip-modal-submit-btn"` ficam alinhados à direita no rodapé, e o botão `trip-modal-delete-btn` permanece oculto (`md:hidden`).

### 4.3 `TripFormBody.vue` _(Dona — Novo, extraído de `TripFormModal.vue`)_

- **Responsabilidade:** Renderizar exclusivamente os campos de `tripPayloadSchema`, `AppRoadDivider`, `UAlert` de erro (`trip-modal-error`) e `TripOdometerBox` dentro de `<div data-testid="modal-log-trip">` e `<UForm :schema="tripPayloadSchema">`.
- **Props / Emits / Expose:**
  ```ts
  // Assinatura ilustrativa — app/components/trips/TripFormBody.vue
  defineProps<{
    formState: TripFormDraft
    errorMessage?: string | null
  }>()
  const emit = defineEmits<{
    submit: [payload: TripPayloadInput]
  }>()
  defineExpose({ submitForm })
  ```
- **Ergonomia Mobile nos Inputs:**
  - Todos os `UInput` (`trip-date-input`, `trip-invoice-input`, `trip-origin-input`, `trip-destination-input`) aplicam `:ui="{ base: 'min-h-12 sm:min-h-10 text-base sm:text-sm' }"` (prevenindo auto-zoom no iOS Safari e assegurando `>= 48 px` de altura no toque).
  - Os campos com prefixo/sufixo (`cargoWeightTons` `ton`, `freightValueReais` `R$`, `tollCostReais` `R$`) utilizam `AppUnitInput` (spec `01`, que já entrega `min-h-12 sm:min-h-10` e `text-base sm:text-sm`) com `inputmode="decimal"` e `step="any"`.
  - Preserva 100% dos `data-testid` existentes (`modal-log-trip`, `trip-modal-error`, `trip-date-input`, `trip-invoice-input`, `trip-origin-input`, `trip-destination-input`, `trip-cargo-input`, `trip-freight-input`, `trip-toll-input`).

### 4.4 `TripOdometerBox.vue` _(Dona — Adaptar)_

- **Responsabilidade:** Agrupar `kmStart`, `kmEnd`, `fuelLiters` e `fuelCostReais` com validação reativa vinculada ao `<UForm>` pai e acoplar `TripTelematicsPreview`.
- **Props / Models:** Mantém exatamente os 4 `defineModel` (`kmStart`, `kmEnd`, `fuelLiters`, `fuelCostReais`) e 1 prop (`tollCostReais`).
- **Variações Responsivas:**
  - Container dos 4 inputs muda de `grid-cols-1 gap-3 md:grid-cols-4` para **`grid-cols-2 gap-3 md:grid-cols-4`**, pareando `KM Inicial` + `KM Final` na primeira linha e `Diesel (Litros)` + `Custo Total Diesel` na segunda linha em smartphones (`base`/`sm`), sem quebrar as 4 colunas em `>= md`.
  - Inputs de odômetro (`trip-km-start-input`, `trip-km-end-input`): `type="number" inputmode="numeric" step="1"` com `min-h-12 sm:min-h-10 text-base sm:text-sm`.
  - Inputs de abastecimento (`trip-fuel-liters-input`, `trip-fuel-cost-input`): `type="number" inputmode="decimal" step="0.1"` / `"0.01"` com `min-h-12 sm:min-h-10 text-base sm:text-sm`.

### 4.5 `TripTelematicsPreview.vue` _(Dona — Adaptar)_

- **Responsabilidade:** Exibir em tempo real o painel estilo "Tacógrafo Virtual" (`L893–915` / `L1264–1277`) calculado via `calculateTripTelematics`.
- **Props:** Mantém as 5 props atuais (`kmStart`, `kmEnd`, `fuelLiters`, `fuelCostReais`, `tollCostReais`).
- **Evolução Responsiva:**
  - Mantém `grid-cols-1 gap-2.5 sm:grid-cols-3` dentro de borda `border-amber-default/40 bg-asphalt-surface` (ou destaque `shadow-amber-glow` quando válido).
  - Preserva literalmente os elementos e textos validados em testes:
    - `data-testid="trip-live-distance"`: `'-- km'`, `'Inválido (End ≤ Start)'` (classe `text-highway-red`) ou `formatKm(distanceKm)`.
    - `data-testid="trip-live-efficiency"`: `'-- km/L'` ou `formatKmPerLiterFromMilli(toMilliKmL(kmPerLiter))`.
  - Adiciona 3º indicador (`data-testid="trip-live-cost-per-km"`): `'-- /km'` quando inválido ou `formatCurrencyFromCents(toCents(telematics.costPerKmReais))` + `'/km'` em `text-highway-green` quando válido.

### 4.6 `TripDeleteModal.vue` _(Dona — Adaptar)_

- **Responsabilidade:** Diálogo de confirmação de exclusão com aviso de remoção em cascata (diesel e pedágio vinculados).
- **Props / Model / Emits:** Mantém `open` (`defineModel`), `trip`, `deleting`, `portal` e emits `confirm`, `cancel`.
- **Mudanças Responsivas:**
  - Substitui `<UModal>` direto por `<AppResponsiveOverlay v-model:open="open" title="Excluir Viagem" description="..." tone="danger" desktop-size="md" :portal="portal">`.
  - Preserva `data-testid="delete-trip-confirm-text"`, `cancel-delete-trip-btn` e `confirm-delete-trip-btn`.
  - No slot `#footer`, aplica `flex flex-col-reverse gap-2 sm:flex-row sm:justify-end` com `min-h-11 w-full sm:w-auto` nos dois botões para facilitar alcance com o polegar no mobile sem alterar o layout desktop.

### 4.7 `TripsFilterBar.vue` _(Dona — Adaptar)_

- **Responsabilidade:** Controlar busca textual (com debounce `150 ms`), período (`month`, `last90days`, `year`), ordenação mobile (`md:hidden`), filtro por UF e CTA `+ Nova Viagem`.
- **Props / Emits:**
  ```ts
  // Assinatura ilustrativa — app/components/trips/TripsFilterBar.vue
  defineProps<{
    search: string
    period: TripPeriodOption
    selectedState: string
    availableStates: readonly string[]
    sortBy?: TripSortField
    sortDir?: TripSortDirection
  }>()
  const emit = defineEmits<{
    'update:search': [value: string]
    'update:period': [value: TripPeriodOption]
    'update:selectedState': [value: string]
    'update:sortBy': [value: TripSortField]
    'update:sortDir': [value: TripSortDirection]
    create: []
  }>()
  ```
- **Adaptações Touch & iOS:**
  - **Busca (`trips-search-input`):** container `w-full sm:w-64`; `<input>` com `w-full min-h-11 sm:min-h-0 py-2 sm:py-1.5 text-base sm:text-xs`.
  - **Período + Ordenação Mobile:** em `< md`, `trips-period-select` (`min-h-11 text-base sm:text-xs w-full sm:w-auto`) divide linha ou empilha com o controle de ordenação `md:hidden`:
    - `<select data-testid="trips-mobile-sort-select" aria-label="Ordenar viagens por" class="min-h-11 flex-1 ... text-base">`: opções `'tripDate'` (`Data`), `'route'` (`Rota`), `'distanceKm'` (`KM Rodados`), `'kmPerLiter'` (`Consumo km/L`), `'costPerKm'` (`Custo/KM`).
    - `<button type="button" data-testid="trips-mobile-sort-dir-btn" class="min-h-11 min-w-11 ..." :aria-label="sortDir === 'asc' ? 'Ordem crescente' : 'Ordem decrescente'">` alternando ícone `i-lucide-arrow-up-narrow-wide` / `i-lucide-arrow-down-wide-narrow`.
  - **Faixa de UFs (`ESTADOS:`):** container `flex w-full items-center gap-1.5 overflow-x-auto flex-nowrap pb-1 md:w-auto md:flex-wrap md:overflow-visible md:pb-0`; botões `trips-state-filter-${uf}` com `shrink-0 whitespace-nowrap min-h-11 px-3 text-xs md:min-h-0 md:px-2 md:py-0.5 md:text-[10px]`.
  - **CTA `+ Nova Viagem` (`new-trip-btn`):** `w-full sm:w-auto min-h-11 sm:min-h-0 justify-center px-4 py-2.5 sm:py-1.5`.

### 4.8 `TripsDataTable.vue` _(Dona — Adaptar minimamente)_

- **Responsabilidade:** Tabela analítica de 10 colunas e rodapé ponderado para tablet e desktop (`>= md`).
- **Props / Emits:** Mantém `trips`, `summary`, `sortBy`, `sortDir` e adiciona apenas prop opcional `syncStatusByTripId?: Record<number, OutboxStatus>` (default `{}`).
- **Mudanças sem quebrar desktop:**
  - Envolvida com `hidden md:block` no root da tabela.
  - Preserva 100% dos `data-testid` existentes (`trips-data-table`, `trip-row`, `sort-*`, `edit-trip-btn`, `delete-trip-btn`, `trips-summary-footer`, `trips-summary-distance`, `trips-summary-kml`, `trips-summary-fuel`, `trips-summary-toll`, `trips-summary-cost-km`).
  - Quando `syncStatusByTripId[trip.id]` existir (`pendente`, `sincronizando`, `erro`, `conflito`), exibe `<ItemSyncBadge :status="syncStatus" compact />` ao lado do nome da rota na coluna 2, sem alterar largura nem ordem das colunas.

### 4.9 `TripsMobileList.vue` _(Dona — Novo, `md:hidden`)_

- **Responsabilidade:** Renderizar o histórico de viagens em smartphones (`< md`) seguindo o padrão visual da Tela 7 (`L1048–1106`), substituindo `<table>` e `<tfoot>` sem perder totais nem ações de edição/exclusão.
- **Props / Emits:**
  ```ts
  // Assinatura ilustrativa — app/components/trips/TripsMobileList.vue
  withDefaults(
    defineProps<{
      trips: readonly TripDto[]
      summary: TripListSummaryDto
      syncStatusByTripId?: Record<number, OutboxStatus>
    }>(),
    { syncStatusByTripId: () => ({}) },
  )
  const emit = defineEmits<{
    edit: [trip: TripDto]
    delete: [trip: TripDto]
  }>()
  ```
- **Estrutura Visual (`md:hidden`):**
  1. **Card de Resumo Consolidado (`data-testid="trips-mobile-summary"`):** posicionado acima dos cards, exibe em `grid grid-cols-3 gap-2` os 3 indicadores principais da lista filtrada: `Distância Total` (`formatKm(summary.totalDistanceKm)`), `Média Ponderada` (`formatKmPerLiterFromMilli(toMilliKmL(summary.weightedAverageKmL))` em `text-amber-default`) e `Custo/KM` (`formatCurrencyFromCents(toCents(summary.weightedCostPerKmReais))`), com subtítulo contando `{{ trips.length }} viagem(ns)` + soma Diesel/Pedágio.
  2. **Cards de Viagem (`data-testid="trip-mobile-card"`, `:data-trip-id="trip.id"`):**
     - **Cabeçalho:** `formatDateBr(trip.tripDate)` + `NF #${trip.invoiceNumber}` (quando presente) em `font-mono text-xs text-highway-muted` à esquerda; `<ItemSyncBadge v-if="syncStatus" :status="syncStatus" />` à direita.
     - **Corpo clicável (`<button type="button" class="w-full text-left ... min-h-11" @click="emit('edit', trip)">`):** rota `{{ trip.origin }} → {{ trip.destination }}` em `font-display text-base font-bold uppercase text-white`, acompanhada de linha secundária `font-mono text-xs text-highway-muted` com carga (`formatCargoTons` se não nula) e frete bruto (`formatCurrencyFromCents(toCents(trip.freightValueReais))`).
     - **Divisor:** `<AppRoadDivider subtle />`.
     - **Rodapé do card:** métricas em `font-mono text-xs` (`formatKm(trip.distanceKm)`, `kmPerLiter` em `text-amber-default font-bold`, custo operacional Diesel + Pedágio) e dois botões de ação explícitos com alvos `min-h-11 min-w-11` (`44×44 px`):
       - `data-testid="mobile-edit-trip-btn"` (`aria-label="Editar viagem ..."`, emite `edit(trip)`)
       - `data-testid="mobile-delete-trip-btn"` (`aria-label="Excluir viagem ..."`, emite `delete(trip)`)

---

## 5. Estados

| Estado                                        | Condição de Disparo                                                                              | Comportamento em `< md` e `>= md`                                                                                                                                                                                              | `data-testid` / Feedback                                              |
| :-------------------------------------------- | :----------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| **Carregando**                                | `pending && trips.length === 0` (sem cache prévio)                                               | Exibe card skeleton/status enquanto busca `/api/trips` e lê `readCache` do IndexedDB                                                                                                                                           | `trips-loading-state`                                                 |
| **Erro (sem cache)**                          | `error && trips.length === 0` e sem dados em `readCache` para o motorista                        | Alerta `UAlert` de erro com botão `"Tentar novamente"` (`min-h-11` no mobile)                                                                                                                                                  | `trips-error-state`, `trips-retry-btn`                                |
| **Vazio (sem dados / filtros sem resultado)** | `trips.length === 0` após resolução de cache/rede                                                | Card com mensagem clara, botão `"Limpar filtros"` (se `hasActiveFilter`) e CTA `"+ Nova Viagem"` (`min-h-11`)                                                                                                                  | `trips-empty-state`, `trips-clear-filters-btn`, `trips-empty-new-btn` |
| **Offline com Cache**                         | `!isOnline` ou falha de rede com snapshot salvo em `readCache`                                   | Lista normalmente as viagens do cache local + mutações da outbox, aplicando filtros/ordenação offline sem exibir `trips-error-state`; `AppMobileTopBar`/`TelemetrySyncBadge` indicam `OFFLINE`                                 | Lista + `ItemSyncBadge` nos itens alterados                           |
| **Pendente / Sincronizando**                  | Item com operação `create`/`update`/`delete` na outbox (`status: 'pendente' \| 'sincronizando'`) | Item permanece visível (ou removido na projeção de `delete`) com badge `Pendente` / `Sincronizando` (`ItemSyncBadge` de `02`) no card mobile e na linha da tabela; no sheet de edição, exibe `"Gravado localmente • Pendente"` | `ItemSyncBadge` (`pendente` / `sincronizando`)                        |
| **Erro de Sync**                              | Item na outbox atingiu `MAX_RETRIES` ou recebeu `400`/`404`                                      | `ItemSyncBadge` exibe estado `Erro` em vermelho; sheet de edição alerta falha e orienta revisão em `OfflineSyncCard.vue` (`/settings#offline-sync`)                                                                            | `ItemSyncBadge` (`erro`)                                              |
| **Conflito (`409`)**                          | `PUT`/`DELETE` falhou por divergência de `expectedUpdatedAt` no servidor                         | `ItemSyncBadge` exibe `Conflito` no card/linha; tentativa de editar item já marcado como `conflito` exibe alerta no modal bloqueando sobrescrita acidental e linkando para `/settings#offline-sync` (`OfflineSyncCard.vue`)    | `ItemSyncBadge` (`conflito`) + `trip-modal-error`                     |

---

## 6. Formulários e Offline

### 6.1 Contrato de Campos e Schemas Zod

Todos os campos preservam integralmente `tripPayloadSchema` (`shared/schemas/trip.schema.ts`), estendido apenas pelos metadados opcionais de sincronização previstos em [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) (`clientId?: string`, `expectedUpdatedAt?: string` em `shared/schemas/sync.schema.ts`):

| Campo do Formulário (`TripFormBody`) | Propriedade Zod (`tripPayloadSchema`) | Tipo / Input HTML / `inputmode`                             | Validação                                                               |
| :----------------------------------- | :------------------------------------ | :---------------------------------------------------------- | :---------------------------------------------------------------------- |
| Data da Viagem *                     | `tripDate`                            | `type="date"`                                               | `AAAA-MM-DD`, calendário válido                                         |
| Número da NF-e / Manifesto CT-e      | `invoiceNumber`                       | `type="text"`                                               | Opcional, máx. 40 chars                                                 |
| Cidade de Origem *                   | `origin`                              | `type="text"`                                               | Obrigatório, formato `"Cidade, UF"` (27 UFs via `tryParseCityAndState`) |
| Cidade de Destino *                  | `destination`                         | `type="text"`                                               | Obrigatório, formato `"Cidade, UF"` (27 UFs via `tryParseCityAndState`) |
| Peso da Carga                        | `cargoWeightTons`                     | `AppUnitInput` (`ton`), `type="number" inputmode="decimal"` | Opcional, `> 0` e `<= 200`                                              |
| Valor do Frete Bruto (R$)            | `freightValueReais`                   | `AppUnitInput` (`R$`), `type="number" inputmode="decimal"`  | Numérico `>= 0`, default `0`                                            |
| Custo de Pedágios no Percurso        | `tollCostReais`                       | `AppUnitInput` (`R$`), `type="number" inputmode="decimal"`  | Numérico `>= 0`, default `0`                                            |
| KM Inicial *                         | `kmStart`                             | `type="number" inputmode="numeric" step="1"`                | Inteiro `>= 0`                                                          |
| KM Final *                           | `kmEnd`                               | `type="number" inputmode="numeric" step="1"`                | Inteiro `> 0` e **`kmEnd > kmStart`**                                   |
| Diesel (Litros) *                    | `fuelLiters`                          | `type="number" inputmode="decimal" step="0.1"`              | `> 0` e `toDeciliters(value) > 0` (`>= 0,1 L`)                          |
| Custo Total Diesel *                 | `fuelCostReais`                       | `type="number" inputmode="decimal" step="0.01"`             | Numérico `>= 0`                                                         |

### 6.2 Fluxo Offline-First (`useTrips.ts` + `useTripModalState` + `app/utils/trips.ts`)

1. **Validação Pré-Gravação (§1.9 e §2.3 da Constituição):**
   - `TripFormBody` valida via `<UForm :schema="tripPayloadSchema">`.
   - `useTripModalState` valida novamente com `tripPayloadSchema.parse(payload)` antes de chamar a API ou gravar na outbox (`useOfflineOutbox` de `02`), garantindo que nenhum dado inválido entre no IndexedDB.
2. **Decisão Online × Offline nas Mutações (`createTrip`, `updateTrip`, `deleteTrip`):**
   - **Online (`isOnline.value === true`):**
     - `createTrip`: gera `clientId = crypto.randomUUID()` e envia `POST /api/trips` com `{ ...payload, clientId }`.
     - `updateTrip`: envia `PUT /api/trips/${tripId}` com `{ ...payload, expectedUpdatedAt: editingTrip.updatedAt }` (se `tripId < 0`, ou seja, viagem ainda pendente na outbox, aplica coalescência direto na outbox em vez de chamar a API!).
     - `deleteTrip`: se `tripId < 0`, executa coalescência na outbox removendo o registro local sem chamar a API; se `tripId > 0`, envia `DELETE /api/trips/${tripId}` com `expectedUpdatedAt` do snapshot em cache.
   - **Offline (`!isOnline.value`) ou falha transitória de rede (sem `statusCode` / timeout / `5xx`):**
     - Enfileira na outbox (`entityType: 'trip'`):
       - **`create`:** atribui `id: clientId` (UUID v4) e `localTempId` negativo único (`-1`, `-2`, ...), mantendo o DTO sintético retornado sem executar `tripDtoSchema.parse` sobre o `id` negativo.
       - **`update` / `delete`:** grava `serverId: tripId` (quando `> 0`) e `expectedUpdatedAt: currentTrip.updatedAt`.
     - **Atenção a erros definitivos online (`400` / `404` / `409`):** nunca devem ser enfileirados silenciosamente como offline; `400`/`404` exibem erro no modal e `409` aciona o fluxo de conflito.
3. **Coalescência na Outbox:**
   - `create` pendente + `update` → atualiza `payload` do item `create` existente (preserva `clientId` e `localTempId`).
   - `create` pendente + `delete` → remove o item `create` da outbox e apaga o item sintético (zero chamadas HTTP futuras).
   - `update` pendente/erro + `update` → substitui `payload`, mantém `expectedUpdatedAt` original e volta a `pendente` (`retryCount = 0`).
   - `update` pendente/erro + `delete` → converte para `delete` mantendo `expectedUpdatedAt` original.
4. **Projeção Otimista Completa (`app/utils/trips.ts`):**
   - **Pool base em `readCache`:** ao receber sucesso de `GET /api/trips`, `useTrips` persiste no IndexedDB (`resource: 'trips'`) tanto a lista da competência quanto os registros conhecidos do motorista para permitir alternância de filtros sem rede.
   - **Projeção em `/trips` (`projectTripsState`):** combina `baseTrips` (de `asyncData` ou fallback `readCache`) com os itens da outbox do motorista (`entityType === 'trip'`), recalculando telemetria com `calculateTripTelematics` e `tryParseCityAndState`, aplicando filtro local de período (`resolveTripDateRange`), busca (`normalizeSearchText` em origem, destino e NF-e/`#NF`), filtro de UF e ordenação nos 5 campos (`tripDate`, `route`, `distanceKm`, `kmPerLiter`, `costPerKm`), além de recalcular `summary` (`calculateTripListSummary`) e `availableStates`.
   - **Projeção virtual de despesas vinculadas (sem duplicar na outbox):**
     - Quando uma viagem entra na outbox (`create`, `update`, `delete`), **apenas a mutação da viagem vai para a outbox** (`02` §3.3).
     - O helper `projectTripLinkedExpensesFromOutbox` em `app/utils/trips.ts` espelha exatamente `buildLinkedTripExpenses` de `server/services/trip.service.ts` (`combustivel` quando `fuelCostCents > 0`, `pedagio` quando `tollCostCents > 0`, `paymentMethod: 'cartao_frota'`, `isTripLinked: true`) e fornece essa projeção para `useExpenses` (`08-despesas.md`), `useDashboard` (`10-painel-principal.md`) e contadores `tripsCount`/`expensesCount` do shell (`AppSidebar` e `AppMobileBottomNav`).
     - Assim que a outbox drena `POST`/`PUT`/`DELETE /api/trips` com sucesso (`2xx`), `TripService` grava/atualiza/exclui em cascata no SQLite e `refreshTripsAndTelemetry` substitui as projeções virtuais pelos IDs reais retornados pelo servidor.
5. **Feedback ao Usuário (Toasts):**
   - Online imediato: `"Viagem registrada com sucesso."` / `"Viagem atualizada com sucesso."` / `"Viagem excluída com sucesso."` (`color: 'success'`, preservando assertions de `test/e2e/trips.spec.ts`).
   - Salvo offline na outbox: `"Viagem salva localmente — será sincronizada quando houver conexão."` (ou `"Alterações salvas localmente..."` / `"Exclusão salva localmente..."`, `color: 'warning'`, `icon: 'i-lucide-cloud-off'`).

---

## 7. Biometria

- **Ocorrências no protótipo:** Nenhuma nas Telas 5 (`L796–928`), 7 (`L1022–1115`) ou 9 (`L1214–1296`).
- **Ocorrências no código atual:** Nenhuma nos arquivos de Viagens.
- **Decisão:** Conforme [`00-overview.md`](./00-overview.md) §7.1, a biometria está integralmente removida do aplicativo web; nenhuma interação nesta tela utiliza autenticação biométrica.

---

## 8. Acessibilidade e Desempenho

- **Alvos de toque (`>= 44×44 px`):**
  - Todos os inputs de `TripFormBody` e `TripOdometerBox` em `< sm`: `min-h-12` (`48 px`).
  - Botões de filtro UF (`trips-state-filter-*`), ordenação mobile, busca, período, `+ Nova Viagem`, editar/excluir em `TripsMobileList` e cancelar/confirmar em `TripDeleteModal`: `min-h-11` (`44 px`, e `min-w-11` em botões iconográficos).
  - CTA principal de salvar no sheet mobile (`< md`): `h-12` a `h-14` (`48–56 px`).
- **Prevenção de auto-zoom no iOS Safari:**
  - Todos os `<input>` e `<select>` (`TripsFilterBar`, `TripFormBody`, `TripOdometerBox`, `AppUnitInput`) usam `text-base sm:text-sm` ou `text-base sm:text-xs` (`16 px` no `< sm`).
- **Teclados virtuais adequados:**
  - `kmStart` e `kmEnd` usam `type="number" inputmode="numeric" step="1"`.
  - `cargoWeightTons`, `freightValueReais`, `tollCostReais`, `fuelLiters` e `fuelCostReais` usam `type="number" inputmode="decimal" step="any"` (ou `0.1` / `0.01`).
- **Foco, Semântica e Contraste (`vuejs-accessibility`):**
  - Cada card em `TripsMobileList` separa o `<button type="button">` principal de edição dos botões `mobile-edit-trip-btn` e `mobile-delete-trip-btn` (sem botões aninhados dentro de elemento clicável, evitando falha de acessibilidade HTML!).
  - Botões com ícone exclusivo possuem `aria-label` contextualizado (`"Editar viagem Santos, SP para Rondonópolis, MT"`).
  - Indicadores de ordenação e divisores `AppRoadDivider` usam `aria-hidden="true"`.
  - Todos os controles interativos mantêm foco visível (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default` ou `focus:border-amber-default`) e contraste `>= 4.5:1` sobre `#141416`/`#1d1d20`.
- **Desempenho e Listas Longas:**
  - Zero bibliotecas pesadas de data-grid ou virtualização prematura; `TripsMobileList` e `TripsDataTable` alternam via CSS (`md:hidden` / `hidden md:block`), e cálculos de projeção em `app/utils/trips.ts` são executados em `computed` memoizado em `O(n)` sobre o mês/período filtrado (tipicamente dezenas de viagens por competência).
  - Nenhuma imagem raster ou SVG grande na tela (apenas ícones leves `UIcon` de Lucide).

---

## 9. Estratégia de Testes

1. **Testes Unitários (`test/unit/trips-offline.spec.ts` — Vitest Node):**
   - `projectTripsState` e `filterAndSortTripsOffline`: criação offline com `localTempId < 0`, edição e exclusão otimistas, filtro por `period` (`month`, `last90days`, `year`), filtro UF, busca normalizada sem acentos e `#NF`, ordenação nos 5 campos (`asc`/`desc`), recálculo de `availableStates` e `summary`.
   - `projectTripLinkedExpensesFromOutbox`: geração virtual de despesas `combustivel` e `pedagio` para criação/edição offline e supressão em exclusão, batendo 1:1 com os valores do `TripService`.
   - Coalescência na outbox de viagens (`create+update`, `create+delete`, `update+update`, `update+delete`).
2. **Testes de Integração Nuxt (`test/nuxt/` — `@nuxt/test-utils` + `happy-dom`):**
   - **Atualizar/preservar `trip-modal.spec.ts`:** garantir 100% de passagem dos testes existentes de cálculo ao vivo, erro de odômetro (`kmEnd <= kmStart`), criação, edição, cancelamento e contador da sidebar; adicionar casos para:
     - Modo mobile (`matchMedia` mockado `< 768px`): renderiza `UDrawer` (bottom sheet), exibe indicador de status de sync (`"Gravado localmente • Pendente"` / `"Sincronizado"`) e botão `trip-modal-delete-btn` acionando `TripDeleteModal`.
     - Submissão offline (`isOnline = false`): grava na outbox via `tripPayloadSchema`, não dispara `$fetch` e emite estado pendente.
   - **Atualizar/preservar `trips-page.spec.ts`:** preservar todos os testes desktop existentes (`trip-row`, `trips-summary-footer`, filtros, ordenação) e adicionar cobertura para:
     - `TripsMobileList`: exibe `trips-mobile-summary`, cards `trip-mobile-card`, `ItemSyncBadge` em item pendente/conflito, `trips-mobile-sort-select` + `trips-mobile-sort-dir-btn` atualizando a ordenação.
     - Fallback para `readCache` quando `GET /api/trips` falha offline.
3. **Testes E2E (`test/e2e/trips.spec.ts` + suíte mobile/offline):**
   - **Desktop (`1280×800`):** fluxo completo já existente em `test/e2e/trips.spec.ts` deve passar sem alteração de seletores ou regressão visual.
   - **Mobile (`390×844` e verificação de `320×568`):**
     - Verificar `scrollWidth <= clientWidth` (zero overflow horizontal) em `/trips` e dentro do `UDrawer` de criação/edição.
     - Abrir `UDrawer` pelo botão `+ Nova Viagem`, testar cálculo ao vivo (`1.740 km`, `2,41 km/L`, custo/km), criar viagem offline (`context.setOffline(true)`), recarregar página offline, confirmar persistência no card mobile (`ItemSyncBadge` = `Pendente`) e projeção em `/expenses` (`combustivel` e `pedagio`), restaurar conexão (`setOffline(false)`) e confirmar gravação única no SQLite (`clientId` idempotente).
     - Tocar em card mobile → abrir sheet de edição (Tela 9) → acionar `Excluir Viagem` → confirmar em `TripDeleteModal` (offline e online).
     - Simular conflito `409` alterando a viagem no SQLite enquanto editada offline → validar marcação `Conflito` no card e na edição.

---

## 10. Gates da CONSTITUTION Aplicáveis (G1–G14)

| Gate                                    |     Relevância nesta Spec      | Cuidado Obrigatório                                                                                                                                                                                                           |
| :-------------------------------------- | :----------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **G1 (`format:check`)**                 |          Obrigatório           | Formatação Prettier incluindo ordenação de classes Tailwind                                                                                                                                                                   |
| **G2 (`lint`)**                         |            Crítico             | `0` erros e `0` warnings: `better-tailwindcss` (sem classes arbitrárias desnecessárias), `vuejs-accessibility` (labels, sem botões aninhados), zero `any`/`console.log`                                                       |
| **G3 (`typecheck`)**                    |            Crítico             | `vue-tsc` com `strict: true`, `exactOptionalPropertyTypes: true` e `noUncheckedIndexedAccess: true`                                                                                                                           |
| **G4 (Tamanho & Complexidade)**         |          **Crítico**           | **Todos os `.vue` `<= 250` linhas** (extrair `TripFormBody.vue` de `TripFormModal.vue`); **`useTrips.ts` e `app/utils/trips.ts` `<= 300` linhas**; funções `<= 50` linhas; complexidade ciclomática `<= 10`; **props `<= 8`** |
| **G5 (`dup:check`)**                    |              Alto              | Extrair parsers numéricos repetidos (`parseNumberField` hoje duplicado entre `TripFormModal.vue` e `TripOdometerBox.vue`) para `app/utils/trips.ts` para manter `jscpd <= 3%`                                                 |
| **G6 (`unused:check`)**                 |          Obrigatório           | Zero exports mortos em `app/utils/trips.ts` ou `useTrips.ts` (`knip`)                                                                                                                                                         |
| **G7 / G8 (`deps:check`, `test:arch`)** |          **Crítico**           | Componentes em `app/components/trips/` nunca importam `$fetch`, `useApiFetch` ou `useTrips` diretamente; **zero `z.object(` fora de `shared/schemas/`**                                                                       |
| **G9 (`test:coverage`)**                |            Crítico             | Cobertura `>= 90%` de linhas e branches em `TripFormBody.vue`, `TripsMobileList.vue`, `app/utils/trips.ts` e alterações em `useTrips.ts`                                                                                      |
| **G10 (`build`)**                       |          Obrigatório           | Build SSR + `@vite-pwa/nuxt` verde sem erros de hidratação                                                                                                                                                                    |
| **G11 / G12 (`audit` / `secrets`)**     |          Obrigatório           | Sem novas dependências npm e sem segredos em código ou testes                                                                                                                                                                 |
| **G13 (`test:e2e`)**                    |            Crítico             | Suíte `test/e2e/trips.spec.ts` (`1280×800`) + cenários mobile (`390×844`) e offline/sync                                                                                                                                      |
| **G14 (`test:load:smoke`)**             | Aplicável se rota/API alterada | Coberto em conjunto com as evoluções de API descritas na spec `02`                                                                                                                                                            |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### Checklist de Aceite

- [ ] `TripFormModal.vue` refatorado com `TripFormBody.vue` e helpers em `app/utils/trips.ts`, com todos os `.vue <= 250` linhas e `.ts <= 300` linhas.
- [ ] Criação e edição de viagens rodam no mesmo `TripFormModal.vue` via `AppResponsiveOverlay`: `UDrawer` bottom sheet quase tela cheia em `< 768px` e `UModal` em `>= 768px`, sem novas rotas.
- [ ] Em modo edição mobile (`< 768px`), o sheet exibe status de sincronização local e botão secundário destrutivo `"Excluir Viagem"` acionando `TripDeleteModal`.
- [ ] Em `< 768px`, `/trips` exibe `TripsMobileList.vue` (`md:hidden`) com resumo consolidado, cards estilo Tela 7, `ItemSyncBadge` em pendências/erros/conflitos e controle de ordenação em `TripsFilterBar.vue`.
- [ ] Em `>= 768px`, `TripsDataTable.vue` e todos os `data-testid` existentes funcionam sem regressão visual ou funcional; testes `test/nuxt/trip-modal.spec.ts`, `test/nuxt/trips-page.spec.ts` e `test/e2e/trips.spec.ts` passam 100%.
- [ ] Zero overflow horizontal em `/trips` e nos drawers de viagem nas larguras `320px`, `390px`, `768px`, `1024px` e `1440px`.
- [ ] Todos os alvos de toque atingem `>= 44×44 px` (`min-h-11`) no mobile, inputs usam `text-base sm:text-sm` / `text-base sm:text-xs` (sem zoom no iOS) e `inputmode` numérico/decimal apropriado.
- [ ] Criação, edição e exclusão offline validam por `tripPayloadSchema`, gravam na outbox com coalescência, projetam otimisticamente `trips`, `summary`, `availableStates` e despesas vinculadas (`combustivel` e `pedagio`) sem duplicá-las na outbox, filtram/ordenam localmente e tratam conflito `409`.

### Dependências de Outras Specs

- **[`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md):** `AppResponsiveOverlay.vue`, evolução de `AppUnitInput.vue`, shell `default.vue` (`AppMobileTopBar`, `AppMobileBottomNav`) e tokens Night Highway.
- **[`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md):** `ItemSyncBadge.vue`, `useNetworkStatus.ts`, `useOfflineStorage.ts`, `useOfflineOutbox.ts`, `shared/schemas/sync.schema.ts` e extensões `clientId` / `expectedUpdatedAt` / `409` em `/api/trips`.

### Pontos em Aberto

1. Confirmar como `DELETE /api/trips/[id]` receberá `expectedUpdatedAt` no contrato da spec `02` (query string `?expectedUpdatedAt=...` ou body opcional validado via Zod no handler `[id].delete.ts`, atento ao comportamento do `test/arch/layers.spec.ts` e proxies HTTP que ignoram body em `DELETE` — query string é mais segura).
2. Confirmar se a criação de viagem em `default.vue` quando disparada fora de `/trips` (ex.: no Dashboard `/` via `DashboardMobileQuickActions`) deve permitir exclusão via `TripDeleteModal` montado em `default.vue` ou apenas quando `editingTrip` estiver aberto em modo edição (recomenda-se montar uma instância dedicada no `default.vue` controlada pelo `@delete` do `TripFormModal` para funcionar em qualquer rota sem duplicar com o `TripDeleteModal` de `/trips`).

---

## 12. Sugestões Futuras (Fora de Escopo)

Elementos presentes apenas em `estrada-plus-prototype.html` e deliberadamente mantidos **fora do escopo** desta entrega para preservar `tripPayloadSchema`, a portabilidade do banco SQLite e o escopo aprovado em `00-overview.md`:

1. **Datas de Saída e Chegada separadas (`L1241–1250` e `L1053`):** substituição da data única `tripDate` por intervalo `departureDate` + `arrivalDate` na viagem.
2. **Entrada do Peso da Carga em `kg` (`L843–847`):** o protótipo recebe peso em quilogramas (`37500 kg`), enquanto o sistema atual adota `cargoWeightTons` em toneladas (`ton`, máximo `200 ton` em `tripPayloadSchema`), mantendo conversão para `cargoWeightKg` apenas na camada de persistência.
3. **Descrição/Tipo da Carga (`L1059`, `L1078`):** rótulos como `"Soja a granel"` ou `"Fertilizante embalado"` nos cards exigem novo campo no banco e no schema.
4. **Status de Ciclo da Viagem (`"Concluída"`, `L1054`):** o domínio atual registra viagens já realizadas (telemetria fechada com `kmStart` e `kmEnd`); o badge do cabeçalho do card nesta entrega é utilizado exclusivamente pelo `ItemSyncBadge` (`pendente`, `sincronizando`, `erro`, `conflito`).
5. **Campo de Rota concatenada editável (`L1237–1238`):** mantidos os dois campos separados `"Cidade, UF"` (`origin` e `destination`) exigidos por `tripPayloadSchema`.
