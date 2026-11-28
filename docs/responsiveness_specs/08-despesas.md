# 08 — Especificação de Tela: Despesas Operacionais & Lançamento (`/expenses` + Sheet)

> **Dona de:** [app/pages/expenses.vue](../../app/pages/expenses.vue), [ExpenseFormModal.vue](../../app/components/expenses/ExpenseFormModal.vue), `ExpenseFormBody.vue` _(novo — extração obrigatória por limite §4.1)_, [ExpensesCategoryBar.vue](../../app/components/expenses/ExpensesCategoryBar.vue), [ExpensesDataTable.vue](../../app/components/expenses/ExpensesDataTable.vue), `ExpensesMobileList.vue` _(novo)_ e evolução offline de [useExpenses.ts](../../app/composables/useExpenses.ts) / [app/utils/expenses.ts](../../app/utils/expenses.ts) / `app/utils/expenses-offline.ts` _(novo)_.
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) — **Tela 6** (`L930–1020`, `renderLogExpense`) e **Tela 8** (`L1118–1211`, `renderExpenseHistory`).
> **Referências Transversais:** [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md) (`AppResponsiveOverlay`, `AppUnitInput`, `AppRoadDivider`, shell mobile, touch targets) · [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) (`ItemSyncBadge`, `useOfflineOutbox`, `useOfflineStorage`, `useNetworkStatus`, `sync.schema.ts`, `409 Conflict`).

---

## 1. Visão Geral

Esta especificação cobre o fluxo completo do **Diário Contábil de Despesas Operacionais** no Estrada+:

| Protótipo Mobile (`estrada-plus-prototype.html`)            | Faixa de Linhas | Alvo no Nuxt 4                                                                                                               | Relação Arquitetural                                                                                                                                                                                         |
| :---------------------------------------------------------- | :-------------: | :--------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tela 6 — Lançar Despesa (`renderLogExpense`)**            |   `L930–1020`   | `app/components/expenses/ExpenseFormModal.vue` + `ExpenseFormBody.vue`                                                       | **Sem nova rota:** abre via `useGlobalModals` dentro de `AppResponsiveOverlay` (`UDrawer` bottom sheet em `< md`; `UModal` em `>= md`), atendendo criação e edição a partir de `/`, `/trips` ou `/expenses`. |
| **Tela 8 — Histórico de Despesas (`renderExpenseHistory`)** |  `L1118–1211`   | `app/pages/expenses.vue` + `ExpensesCategoryBar.vue` + `ExpensesMobileList.vue` (`< md`) / `ExpensesDataTable.vue` (`>= md`) | **1:1:** listagem filtrável por competência mensal e categoria, mantendo tabela integral em `>= md` e cards compactos em `< md`.                                                                             |

### Princípios desta entrega

1. **Zero regressão no desktop:** todos os `data-testid`, colunas da tabela, seletores de formulário e fluxos de `test/nuxt/expenses-page.spec.ts`, `test/nuxt/expense-modal.spec.ts` e `test/e2e/expenses.spec.ts` permanecem intactos em `>= md`.
2. **Aderência estrita ao domínio:** preservação das **6 categorias oficiais** (`EXPENSE_CATEGORIES`), dos **5 meios de pagamento oficiais** (`PAYMENT_METHODS`) e dos schemas Zod compartilhados em `shared/schemas/expense.schema.ts`.
3. **Offline-First de ponta a ponta:** criação, edição e exclusão de despesas operam sem rede na `outbox` com recálculo otimista imediato de contadores por categoria, totalizadores e exibição virtual de despesas de combustível/pedágio vinculadas a viagens pendentes.

---

## 2. Estado Atual × Alvo

| Artefato Atual                                                                   | Linhas Atuais |         Situação         | Alvo / Gap Identificado                                                                                                                                                                                                                                              |
| :------------------------------------------------------------------------------- | :-----------: | :----------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [app/pages/expenses.vue](../../app/pages/expenses.vue)                           |     `126`     |       **Adaptar**        | Integrar `ExpensesMobileList` (`md:hidden`) ao lado de `ExpensesDataTable` (`hidden md:block`), adicionar confirmação de exclusão no mobile via `AppResponsiveOverlay` (`tone="danger"`), badge/alerta de estado offline e mapa de status de sincronização por item. |
| [ExpenseFormModal.vue](../../app/components/expenses/ExpenseFormModal.vue)       |     `257`     |  **Extrair + Adaptar**   | **Violação pré-existente da §4.1 (`257 > 250` linhas).** Migrar `<UModal>` para `AppResponsiveOverlay` (`tone="expense"`), exibir banner offline/vinculação e extrair o corpo do `<UForm>` para `ExpenseFormBody.vue` (deixando o modal com `~110` linhas).          |
| `app/components/expenses/ExpenseFormBody.vue`                                    |       —       |   **Criar (Extração)**   | Concentrar `<UForm :schema="expensePayloadSchema">`, chips táteis `>= 48px` (`< md`) + `<select>` (`>= md`) para as 6 categorias, destaque para `R$`, inputs com `text-base sm:text-sm` e `inputmode="decimal"`, além do vínculo condicional `fuelLiters`.           |
| [ExpensesCategoryBar.vue](../../app/components/expenses/ExpensesCategoryBar.vue) |     `50`      |       **Adaptar**        | Scroll horizontal `overflow-x-auto flex-nowrap md:flex-wrap` no mobile, pílulas com alvo mínimo `min-h-11` (`44px`), botão `+ Nova Despesa` full-width `min-h-12` em `< md`, preservando contadores dinâmicos (`TODAS (N)` + 6 categorias).                          |
| [ExpensesDataTable.vue](../../app/components/expenses/ExpensesDataTable.vue)     |     `152`     |   **Adaptar (Mínimo)**   | Envolver em `hidden md:block` (ou aplicar na instância em `expenses.vue`) e integrar `ItemSyncBadge` opcional na coluna descrição/status para itens com estado offline pendente/erro/conflito, sem alterar colunas nem `data-testid`.                                |
| `app/components/expenses/ExpensesMobileList.vue`                                 |       —       |        **Criar**         | Lista em cards (`md:hidden`) baseada na Tela 8 (`L1143–1202`): card de resumo no topo, monograma/badge tipográfico por categoria, descrição, badge `Viagem #<id>`, `ItemSyncBadge`, litros/R$/L, pagamento, comprovante e ações touch `>= 44×44 px`.                 |
| [app/composables/useExpenses.ts](../../app/composables/useExpenses.ts)           |     `260`     |       **Adaptar**        | **Atenção ao teto de `300` linhas da §4.1.** Integrar `readCache` (`IndexedDB`), enqueue/coalescência na `useOfflineOutbox`, envio idempotente (`clientId` + `expectedUpdatedAt`), tratamento de `409` e fallback de rede transparente.                              |
| [app/utils/expenses.ts](../../app/utils/expenses.ts)                             |     `206`     |       **Adaptar**        | Adicionar metadados visuais mobile (`EXPENSE_CATEGORY_MOBILE_BADGE`: letra + classes semânticas por categoria) mantendo o arquivo `<= 250` linhas (teto `300`L).                                                                                                     |
| `app/utils/expenses-offline.ts`                                                  |       —       |        **Criar**         | Isolar funções puras (`<= 200`L) de projeção otimista (`outbox` de despesas + despesas vinculadas virtuais de viagens pendentes), filtragem por mês/categoria, ordenação e recálculo de `ExpenseListSummary` em centavos inteiros.                                   |
| [app/layouts/default.vue](../../app/layouts/default.vue)                         |     `164`     | **Consumir (Dono `01`)** | Passar `isOnline` para `ExpenseFormModal` e diferenciar toast de sucesso online (`"Despesa lançada com sucesso."` / `"Despesa atualizada com sucesso."`) vs salvo localmente offline (`"Salvo localmente — será sincronizado quando houver conexão."`).              |

---

## 3. Comportamento por Breakpoint

| Breakpoint                 | Shell & Navegação (`01`)                                                                                              | `/expenses` (Header + Filtros + Lista)                                                                                                                                                                                                                                                                                                | `ExpenseFormModal` (Tela 6)                                                                                                                                                                                                                                                                                                      |
| :------------------------- | :-------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`base` (`320px–639px`)** | `AppMobileTopBar` (seletor de mês + badge sync) + `AppMobileBottomNav` (aba `Despesas` ativa em `text-expense-blue`). | Header compacto (`text-2xl sm:text-3xl`). `ExpensesCategoryBar` em coluna única: faixa horizontal rolável de pílulas (`overflow-x-auto flex-nowrap`, `min-h-11`), label `CATEGORIA:` em `sr-only sm:not-sr-only`, CTA `+ Nova Despesa` com `w-full min-h-12`. Lista em `ExpensesMobileList` (`md:hidden`) com card de resumo no topo. | `AppResponsiveOverlay` renderiza `UDrawer` (`direction="bottom"`, `max-h-[94dvh]`). Categoria em chips `grid-cols-2 gap-2` (`min-h-12`). Valor `R$` em destaque logo após categoria. Demais campos em 1 coluna (`text-base`, `min-h-12`). Footer sticky `flex-col-reverse gap-2` com botões `h-12`/`h-14` respeitando `pb-safe`. |
| **`sm` (`>= 640px`)**      | Idêntico ao `base` até `1023px`.                                                                                      | Label `CATEGORIA:` visível; espaçamento interno `p-4`; pílulas continuam em faixa rolável até `767px`.                                                                                                                                                                                                                                | Chips de categoria mantidos até `767px`; botões de footer podem alinhar lado a lado (`sm:flex-row sm:justify-end`); fontes de inputs podem retornar a `sm:text-sm` mantendo `>= 16px` em `< 640px`.                                                                                                                              |
| **`md` (`>= 768px`)**      | Ainda sob `AppMobileTopBar` + `AppMobileBottomNav` até `1023px`.                                                      | `ExpensesCategoryBar` em `md:flex-row md:items-center md:justify-between` com `md:flex-wrap` (sem scroll horizontal). `ExpensesMobileList` oculta (`md:hidden`) e `ExpensesDataTable` visível (`hidden md:block`) com todas as 9 colunas + barra de resumo inferior.                                                                  | `AppResponsiveOverlay` alterna para `UModal` (`max-w-xl`, borda `border-2 border-expense-blue/70`). Chips ocultos (`md:hidden`), `<select data-testid="expense-category-select">` visível (`hidden md:block`). Grid de formulário 2 colunas (`md:grid-cols-2`) igual ao desktop atual.                                           |
| **`lg` (`>= 1024px`)**     | `AppSidebar` (`w-64`) + `AppTopBar` (`open-expense-modal-btn`).                                                       | Layout completo desktop com `p-8 space-y-8` e tabela integral `ExpensesDataTable`.                                                                                                                                                                                                                                                    | `UModal` centralizado (`max-w-xl`) exatamente como no desktop atual.                                                                                                                                                                                                                                                             |
| **`xl` (`>= 1280px`)**     | Igual ao `lg`.                                                                                                        | Largura confortável para todas as 9 colunas de `ExpensesDataTable` sem scroll horizontal interno na tabela.                                                                                                                                                                                                                           | Igual ao `lg`.                                                                                                                                                                                                                                                                                                                   |

---

## 4. Componentes

> **Regra de dono único:** Esta spec define detalhadamente apenas os componentes de sua propriedade. `AppResponsiveOverlay`, `AppUnitInput`, `AppRoadDivider`, `AppMobileTopBar` e `AppMobileBottomNav` pertencem à [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md); `ItemSyncBadge` pertence à [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md).

### 4.1 `app/pages/expenses.vue` (Dona: `08`)

- **Responsabilidade:** Compor cabeçalho da competência ativa, `ExpensesCategoryBar`, estados de carregamento/erro/vazio, alternância responsiva `ExpensesMobileList` (`< md`) / `ExpensesDataTable` (`>= md`) e o overlay de confirmação de exclusão no mobile.
- **Mudanças sem quebrar desktop:**
  - Preserva `data-testid="screen-expenses"`, `expenses-loading-state`, `expenses-error-state`, `expenses-retry-btn`, `expenses-empty-state` e `expenses-empty-create-btn`.
  - Adiciona banner informativo discreto (fora do estado de erro fatal) quando `!isOnline` ou quando houver pendências locais (`pendingCount > 0`), mantendo a listagem visível a partir do cache.
  - Em `ExpensesDataTable` (`hidden md:block`), `@delete` mantém chamada direta a `handleDeleteExpense` (preservando `test/nuxt/expenses-page.spec.ts` e `test/e2e/expenses.spec.ts`).
  - Em `ExpensesMobileList` (`md:hidden`), `@request-delete` preenche `expensePendingDelete` e abre um `AppResponsiveOverlay` (`tone="danger"`, `title="Excluir Despesa"`) com botão `Confirmar Exclusão` (`min-h-12`, `data-testid="mobile-confirm-delete-expense-btn"`) e `Cancelar` (`min-h-12`, `data-testid="mobile-cancel-delete-expense-btn"`), prevenindo exclusões acidentais por toque durante a rolagem.
  - Quando `expensePendingDelete?.isTripLinked` for `true`, o texto de confirmação alerta explicitamente que a remoção afeta apenas o lançamento no diário contábil (a viagem vinculada `#{{ tripId }}` não é apagada automaticamente).

### 4.2 `ExpenseFormModal.vue` (Dona: `08`)

- **Responsabilidade:** Casca de diálogo/drawer responsivo (`AppResponsiveOverlay`), exibição de erros de API/rede (`expense-modal-error`), aviso de modo offline, aviso de item vinculado a viagem (`isTripLinked`), instância de `ExpenseFormBody` e botões de ação no `#footer`.
- **Meta de tamanho (§4.1):** reduzir de `257` linhas para `~105–125` linhas.
- **Contrato de Props / Model / Emits (`6` entradas `<= 8`):**
  ```ts
  // Assinatura ilustrativa — app/components/expenses/ExpenseFormModal.vue
  const open = defineModel<boolean>('open', { default: false })

  const props = withDefaults(
    defineProps<{
      editingExpense?: ExpenseDto | null
      defaultDate: string
      saving?: boolean
      errorMessage?: string | null
      isOnline?: boolean
    }>(),
    {
      editingExpense: null,
      saving: false,
      errorMessage: null,
      isOnline: true,
    },
  )

  const emit = defineEmits<{
    submit: [payload: ExpensePayloadInput]
  }>()
  ```
- **Estrutura e variações responsivas:**
  - Renderiza `<AppResponsiveOverlay v-model:open="open" tone="expense" desktop-size="xl" :title="isEditing ? 'Editar Despesa' : 'Lançar Nova Despesa'" description="Registro contábil de combustível, oficina e diárias">`.
  - No slot `#header-icon` (usado no `UDrawer` mobile), exibe badge compacta `Saída de Caixa` (`font-mono text-[10px] font-bold text-expense-blue uppercase`), espelhando `L945` da Tela 6.
  - No slot `#default`:
    - Container `<div data-testid="modal-log-expense" class="space-y-4">` (mantendo exatamente o seletor usado pelos testes).
    - `<AppRoadDivider subtle />`.
    - `<UAlert v-if="!isOnline" color="warning" variant="subtle" ...>` informando salvamento local automático na fila de sincronização.
    - `<UAlert v-if="editingExpense?.isTripLinked" color="secondary" variant="subtle" ...>` avisando sobre o vínculo com `Viagem #{{ editingExpense.tripId }}`.
    - `<UAlert v-if="errorMessage" data-testid="expense-modal-error" color="error" ... />`.
    - `<ExpenseFormBody :form-id="formId" :open="open" :editing-expense="editingExpense" :default-date="defaultDate" @submit="emit('submit', $event)" />`.
  - No slot `#footer`:
    - Container `flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3`:
      - `UButton` (`type="button"`, `label="Cancelar"`, `data-testid="expense-cancel-btn"`, `class="min-h-12 w-full justify-center sm:min-h-0 sm:w-auto"`).
      - `UButton` (`type="submit"`, `:form="formId"`, `:loading="saving"`, `:label="isEditing ? 'Salvar Alterações' : 'Salvar Despesa'"`, `data-testid="expense-submit-btn"`, `class="min-h-12 w-full justify-center bg-expense-blue ... sm:min-h-0 sm:w-auto"`).

### 4.3 `ExpenseFormBody.vue` (Dona: `08` — Novo)

- **Responsabilidade:** Gerenciar o estado reativo local `formState` (`ExpenseFormState`), validação com `expensePayloadSchema`, normalização com `normalizeExpensePayload`, lógica condicional de `fuelLiters` e renderização ergonômica dos 7 campos do formulário.
- **Meta de tamanho (§4.1):** `~145–170` linhas (`<= 250`).
- **Contrato de Props / Emits (`4` props `<= 8`):**
  ```ts
  // Assinatura ilustrativa — app/components/expenses/ExpenseFormBody.vue
  const props = defineProps<{
    formId: string
    open: boolean
    editingExpense: ExpenseDto | null
    defaultDate: string
  }>()

  const emit = defineEmits<{
    submit: [payload: ExpensePayloadInput]
  }>()
  ```
- **Organização responsiva dos campos (Tela 6 `L948–998` × Desktop atual):**
  1. **Categoria (`category`):**
     - **Mobile (`md:hidden`):** `<fieldset>` com `<legend>` `Categoria da Despesa *` e `grid grid-cols-2 gap-2` contendo todas as **6 opções oficiais** de `EXPENSE_CATEGORY_OPTIONS`. Cada botão (`type="button"`, `:aria-pressed="formState.category === item.value"`, `:data-testid="`expense-category-chip-${item.value}`"`) tem `min-h-12 px-3 rounded-sm font-mono text-xs`, recebendo `border-2 border-expense-blue bg-expense-blue/15 font-bold text-expense-blue shadow-blue-glow` quando selecionado.
     - **Desktop/Tablet (`hidden md:block`):** preserva `<select :id="categorySelectId" v-model="formState.category" data-testid="expense-category-select">` exatamente no DOM para `>= md` e compatibilidade integral com `test/nuxt/expense-modal.spec.ts` e `test/e2e/expenses.spec.ts`.
  2. **Valor Total Pago (`amountReais`):**
     - Posicionado no fluxo com `order-2 md:order-none` dentro do container flex/grid responsivo para aparecer imediatamente abaixo da seleção de categoria no mobile (Tela 6 `L968–974`), retornando à posição em linha no grid `md:grid-cols-2` ao lado de `Litros` no desktop.
     - Consome `AppUnitInput` (dono `01`) com `prefix="R$"`, `tone="expense"`, `active`, `type="number"`, `inputmode="decimal"`, `step="0.01"`, `data-testid="expense-amount-input"`.
  3. **Data (`expenseDate`):** `<UInput type="date" data-testid="expense-date-input" class="w-full font-mono" :ui="{ base: 'min-h-12 text-base sm:min-h-9 sm:text-sm' }" />`.
  4. **Estabelecimento / Descrição (`description`):** `<UInput type="text" data-testid="expense-description-input" class="w-full" :ui="{ base: 'min-h-12 text-base sm:min-h-9 sm:text-sm' }" />`.
  5. **Litros (`fuelLiters`):** sempre montado no DOM (nunca removido por `v-if`, preservando `toBeDisabled()` nos testes), usando `AppUnitInput` com `suffix="L"`, `tone="expense"`, `type="number"`, `inputmode="decimal"`, `step="0.1"`, `:disabled="!isFuelCategory"`, `data-testid="expense-liters-input"`. O watcher limpa `formState.fuelLiters = null` sempre que `formState.category !== 'combustivel'`.
  6. **Forma de Pagamento (`paymentMethod`):** `<select data-testid="expense-payment-select">` com as 5 opções de `PAYMENT_METHOD_OPTIONS` e classes `min-h-12 text-base sm:min-h-0 sm:py-2 sm:text-sm`.
  7. **Número do Cupom / NF-e (`receiptReference`):** `<UInput type="text" data-testid="expense-receipt-input" class="w-full font-mono" :ui="{ base: 'min-h-12 text-base sm:min-h-9 sm:text-sm' }" />`.

### 4.4 `ExpensesCategoryBar.vue` (Dona: `08`)

- **Responsabilidade:** Exibir filtros por categoria com contadores do mês e botão `+ Nova Despesa`.
- **Props / Emits:** inalterados (`activeCategory`, `countsByCategory`; `selectCategory`, `create`).
- **Adaptação responsiva:**
  - Container raiz: `flex flex-col gap-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-3 sm:p-4 md:flex-row md:items-center md:justify-between`.
  - Trilha de pílulas: `flex items-center gap-2 overflow-x-auto flex-nowrap pb-1 md:flex-wrap md:overflow-visible md:pb-0`.
  - Rótulo `CATEGORIA:`: `sr-only sm:not-sr-only sm:mr-1 sm:shrink-0 font-mono text-xs text-highway-muted`.
  - Pílulas (`expense-filter-${option.value}`): `min-h-11 shrink-0 whitespace-nowrap rounded-sm px-3.5 py-2 font-mono text-xs transition-colors md:min-h-0 md:px-3 md:py-1`. Mantém texto `{{ option.pillLabel }} ({{ countsByCategory[option.value] }})`.
  - Botão `+ Nova Despesa` (`expenses-new-btn`): `min-h-12 w-full rounded-sm bg-expense-blue px-4 py-2 font-display text-sm font-semibold tracking-wider text-asphalt-bg uppercase transition-colors hover:bg-expense-blue-dark md:min-h-0 md:w-auto md:py-1.5 md:text-xs`.

### 4.5 `ExpensesDataTable.vue` (Dona: `08`)

- **Responsabilidade:** Tabela analítica completa para `>= md`.
- **Props (`5 <= 8`):** mantém `expenses`, `totalCount`, `totalAmountReais`, `deletingId` e adiciona `syncStatusById?: Record<number, OutboxStatus>` (opcional, default `{}`).
- **Mudanças sem quebrar desktop:**
  - Envolvida com `hidden md:block` no container raiz (`div` externo) ou na página `expenses.vue`.
  - Coluna `ESTABELECIMENTO / DESCRIÇÃO` renderiza `<ItemSyncBadge v-if="syncStatusById[expense.id]" :status="syncStatusById[expense.id]" class="ml-2" />` ao lado do badge `Viagem #{{ expense.tripId }}`.
  - Nenhuma coluna removida, nenhum `data-testid` renomeado, rodapé `expenses-table-summary` preservado.

### 4.6 `ExpensesMobileList.vue` (Dona: `08` — Novo)

- **Responsabilidade:** Listagem mobile (`md:hidden`) inspirada na Tela 8 (`L1143–1202`), otimizada para leitura rápida em cabine e toque seguro.
- **Meta de tamanho (§4.1):** `~140–175` linhas (`<= 250`).
- **Contrato de Props / Emits (`5` props `<= 8`):**
  ```ts
  // Assinatura ilustrativa — app/components/expenses/ExpensesMobileList.vue
  withDefaults(
    defineProps<{
      expenses: ExpenseDto[]
      totalCount: number
      totalAmountReais: number
      deletingId?: number | null
      syncStatusById?: Record<number, OutboxStatus>
    }>(),
    {
      deletingId: null,
      syncStatusById: () => ({}),
    },
  )

  const emit = defineEmits<{
    edit: [expense: ExpenseDto]
    requestDelete: [expense: ExpenseDto]
  }>()
  ```
- **Anatomia visual de cada card (`data-testid="expense-card-${expense.id}"`):**
  - **Cabeçalho de resumo acima dos cards (`data-testid="expenses-mobile-summary"`):** `flex items-center justify-between rounded-lg border border-asphalt-border bg-asphalt-surface px-4 py-3` com `{{ totalCount }} lançamento(s)` e `Total filtrado: {{ formatCurrencyFromCents(toCents(totalAmountReais)) }}` em `text-expense-blue font-bold`.
  - **Monograma tipográfico por categoria (à esquerda, `size-10 shrink-0 rounded border font-display text-sm font-bold flex items-center justify-center`)** definido em `EXPENSE_CATEGORY_MOBILE_BADGE` (`app/utils/expenses.ts`), respeitando a inspiração azul/âmbar/neutro/verde da Tela 8 (`L1149–1193`):
    - `combustivel`: letra `L` — azul (`border-expense-blue/30 bg-expense-blue/10 text-expense-blue`)
    - `pedagio`: letra `T` — azul (`border-expense-blue/30 bg-expense-blue/10 text-expense-blue`)
    - `borracharia`: letra `P` — âmbar (`border-amber-default/30 bg-amber-default/10 text-amber-default`)
    - `manutencao`: letra `M` — neutro claro (`border-asphalt-border-light bg-asphalt-surface-light text-highway-fg`)
    - `alimentacao`: letra `A` — verde (`border-highway-green/30 bg-highway-green/10 text-highway-green`)
    - `outros`: letra `O` — neutro escuro (`border-asphalt-border bg-asphalt-bg text-highway-muted`)
  - **Corpo informacional (`min-w-0 flex-1`):**
    - Linha 1: `expense.description` + `<ItemSyncBadge>` (se houver pendência/sincronizando/erro/conflito) + badge `Viagem #{{ expense.tripId }}` quando `expense.isTripLinked`.
    - Linha 2 (`font-mono text-xs text-highway-muted`): `{{ EXPENSE_CATEGORY_META[expense.category].badgeLabel }} • {{ formatDateBr(expense.expenseDate) }}` + (se `combustivel` e `fuelLiters !== null`: ` • {{ formatLitersFromDeciliters(toDeciliters(expense.fuelLiters)) }} ({{ formatCurrencyFromCents(toCents(expense.pricePerLiterReais ?? 0)) }}/L)`).
    - Linha 3: `PAYMENT_METHOD_META[expense.paymentMethod].tableLabel` + badge de comprovante (`getReceiptBadgeClass(expense.receiptBadgeType)` exibindo `expense.receiptReference ?? 'Sem comprovante'`).
  - **Coluna direita de valor:** `formatCurrencyFromCents(toCents(expense.amountReais))` em `font-mono text-base font-bold text-white whitespace-nowrap`.
  - **Barra inferior de ações do card (`mt-3 flex items-center justify-end gap-2 border-t border-asphalt-border/60 pt-2.5`):**
    - Botão `Editar` (`min-h-11 min-w-11 px-3`, `data-testid="mobile-edit-expense-${expense.id}"`, `:disabled="isPendingVirtualTripExpense"` com aviso visual quando vinculado a viagem ainda não sincronizada).
    - Botão `Excluir` (`min-h-11 min-w-11 px-3`, `data-testid="mobile-delete-expense-${expense.id}"`, `:disabled="deletingId === expense.id || syncStatus === 'sincronizando' || isPendingVirtualTripExpense"`).
    - **Decisão anti-toque acidental:** Não transformar o corpo inteiro do card em botão de clique para edição nem excluir com 1 toque direto na lista mobile; ações ficam explícitas na barra inferior do card e a exclusão sempre solicita confirmação no overlay `tone="danger"`.

### 4.7 Consumidores & Integrações Externas (Outras Specs)

- **`default.vue` (`01`):** instancia `ExpenseFormModal` e fornece `isOnline` + feedback por toast diferenciado (sucesso online vs salvo localmente na outbox).
- **`DashboardMobileQuickActions` (`10`) e `AppTopBar` (`01`):** disparam `openExpenseModal()` em `useGlobalModals` para abrir o mesmo `ExpenseFormModal`.
- **`OfflineSyncCard` (`09` / `02`):** exibe fila de despesas pendentes, erros e resolução de conflitos `409` para itens de `entityType === 'expense'`.

---

## 5. Estados

| Estado                            | Comportamento Online (`>= md` e `< md`)                                                                                               | Comportamento Offline / Sync (`>= md` e `< md`)                                                                                                                                                                                                                                                                  |
| :-------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Loading**                       | Exibe card `expenses-loading-state` apenas quando `pending && expenses.length === 0`.                                                 | Se existir `readCache` do mês em IndexedDB, hidrata imediatamente a lista sem bloquear a tela em loading; skeleton só aparece em primeiro acesso absoluto sem cache.                                                                                                                                             |
| **Vazio**                         | Exibe `expenses-empty-state` + botão `expenses-empty-create-btn` (`min-h-12` no mobile) para a competência/categoria ativa.           | Mesmo comportamento considerando cache local + itens projetados da outbox. Se uma categoria estiver vazia após excluir tudo offline, exibe normalmente `expenses-empty-state`.                                                                                                                                   |
| **Erro de carregamento**          | Exibe `UAlert` (`expenses-error-state`) com `expenses-retry-btn` (`min-h-11` no mobile) somente quando não há dados em memória/cache. | Em falha de rede (`!isOnline` ou erro de transporte), suprime o erro fatal sempre que houver `readCache` válido para o mês, exibindo banner discreto `"Modo offline — exibindo lançamentos salvos no dispositivo"` e mantendo a lista operável.                                                                  |
| **Offline (leitura/escrita)**     | —                                                                                                                                     | CRUD local completo em `IndexedDB` (`outbox` + projeção otimista); badge global em `AppMobileTopBar` / `TelemetrySyncBadge` indica `OFFLINE` + contagem de pendências.                                                                                                                                           |
| **Pendente / Sincronizando**      | Após voltar a rede, `ItemSyncBadge` exibe `Pendente` (âmbar) e depois `Sincronizando` enquanto `useOfflineOutbox` drena a fila FIFO.  | Item recém-criado recebe `localTempId` negativo e é exibido normalmente com `ItemSyncBadge`; ao confirmar `2xx` do servidor, o `localTempId` é substituído pelo `id` real e o item fica limpo.                                                                                                                   |
| **Erro de sync / Conflito `409`** | —                                                                                                                                     | Se `PUT`/`DELETE` receber `409 Conflict`, o item permanece na listagem com `ItemSyncBadge` em estado `Conflito` (vermelho) e link/orientação para resolução em `/settings#offline-sync` (`OfflineSyncCard`, spec `09`). Em `400`/`404` definitivo durante sync em background, marca `Erro` com mensagem `pt-BR`. |

---

## 6. Formulários e Offline

### 6.1 Schemas Zod e Validação Isomórfica

- **Entrada:** `expensePayloadSchema` (`shared/schemas/expense.schema.ts`), estendido conforme `02-offline-sincronizacao.md` com `clientId?: string` (`z.uuid()`) e `expectedUpdatedAt?: string` (`z.iso.datetime()`).
- **Normalização:** `normalizeExpensePayload(data)` zera `fuelLiters` para `null` sempre que `category !== 'combustivel'`.
- **Proibição constitucional (§2.2 / G8):** nenhum `z.object(` declarado em `useExpenses.ts`, `expenses-offline.ts` ou nos componentes `.vue`.
- **Validação pré-enfileiramento:** `ExpenseFormBody` valida via `<UForm :schema="expensePayloadSchema">` antes de emitir `submit`; `useExpenses.ts` executa `expensePayloadSchema.parse(normalized)` novamente antes de gravar na outbox.

### 6.2 Fluxo de Mutação e Coalescência em `useExpenses.ts`

1. **Online (`isOnline === true`):**
   - **`POST /api/expenses`:** envia payload com `clientId` UUID v4 gerado antes do envio (garantindo idempotência no `ExpenseService` mesmo em queda de rede após gravação no SQLite).
   - **`PUT /api/expenses/:id` e `DELETE /api/expenses/:id`:** enviam `expectedUpdatedAt` do snapshot atual (quando conhecido) para detecção de `409 Conflict`.
   - **Tratamento de erro online:**
     - `400` / `403` / `404` / `422` → **não** vai para outbox; propaga erro para `mutationError` / `expense-modal-error` mantendo o formulário aberto (preserva `test/nuxt/expense-modal.spec.ts` e `test/nuxt/expenses-page.spec.ts`).
     - `409 Conflict` → registra na outbox com status `conflito` e `conflictSnapshot` devolvido pelo servidor, exibindo erro orientando resolução em `/settings`.
     - Falha de rede real (sem `statusCode` ou timeout / `!navigator.onLine`) → fallback automático para outbox com status `pendente` e retorno otimista.
2. **Offline (`isOnline === false`):**
   - Não executa `$fetch`; chama `useOfflineOutbox` com `entityType: 'expense'`:
     - **Criação:** gera `clientId` (UUID v4) + `localTempId` negativo único, cria `ExpenseDto` sintético (calculando `pricePerLiterReais` e `receiptBadgeType` via regras idênticas ao `ExpenseService`) e aplica imediatamente na projeção reativa.
     - **Edição (`id < 0`):** coalesce `create + update` no item `pendente` existente, mantendo `clientId` e `localTempId`.
     - **Edição (`id > 0`):** grava/coalesce `update` preservando o `expectedUpdatedAt` original do cache.
     - **Exclusão (`id < 0`):** coalesce `create + delete`, removendo o item da outbox e da lista local sem envio ao servidor.
     - **Exclusão (`id > 0`):** grava/coalesce `delete` com `expectedUpdatedAt` e remove o item da projeção visível.

### 6.3 Projeção Local (`app/utils/expenses-offline.ts`), Filtros e Cache

- **Persistência por competência:** ao obter resposta online para `category === 'todas'`, grava `driver:${driverId}:expenses:${month}` no `readCache` (`useOfflineStorage`). Quando a consulta online ocorrer já filtrada (`category !== 'todas'`), faz merge da fatia retornada ou guarda cache secundário da categoria, evitando perder os demais registros ao desconectar.
- **Proteção contra cache limpo offline (`02` `§9.2`):** `refreshLedgerAndSidebar` e `consumeDirtyCacheFlag` **nunca** executam `clearNuxtData` destrutivo quando `!isOnline.value`.
- **Projeção combinada (despesas + viagens pendentes):**
  ```ts
  // Assinatura ilustrativa — app/utils/expenses-offline.ts
  export function projectExpensesForMonth(input: {
    baseExpenses: readonly ExpenseDto[]
    outboxItems: readonly OutboxItem[]
    driverId: number
    month: string
    activeCategory: ExpenseFilterCategory
  }): {
    expenses: ExpenseDto[]
    summary: ExpenseListSummary
    syncStatusById: Record<number, OutboxStatus>
  }
  ```
  - **Despesas vinculadas virtuais de viagens pendentes (`02` `§3.3` item 5):**
    - Para cada viagem `create` ou `update` ativa na `outbox` pertencente ao `month`, projeta os lançamentos de `combustivel` (`fuelCostReais > 0`) e `pedagio` (`tollCostReais > 0`) seguindo exatamente `buildLinkedTripExpenses` (`server/services/trip.service.ts`), com `isTripLinked: true`, `tripId: tripItem.serverId ?? tripItem.localTempId` e `syncStatusById` espelhando o status da viagem mãe.
    - Para viagens `delete` ativas na `outbox`, oculta da projeção todas as despesas do `readCache` com `tripId === tripItem.serverId`.
  - **Contadores e totais em centavos inteiros:**
    - `countsByCategory` (`todas` e as 6 categorias) é calculado sobre **todas** as despesas projetadas do mês selecionado **antes** de filtrar por `activeCategory`.
    - `totalCount` e `totalAmountReais` refletem a visão filtrada, somando em centavos via `toCents` / `fromCents` (`#shared/utils/units`) para zero erro de ponto flutuante.
  - **Bloqueio de edição em despesa virtual de viagem não sincronizada (`tripId < 0`):** se a viagem mãe ainda não possui `serverId` positivo, a UI bloqueia edição/exclusão direta dessa linha/card exibindo orientação para editar na viagem vinculada ou aguardar sincronização.

---

## 7. Biometria

- **Ocorrências no protótipo:** nenhuma nas Telas 6 (`L930–1020`) e 8 (`L1118–1211`).
- **Ocorrências no código atual:** nenhuma em `app/pages/expenses.vue`, `app/components/expenses/*` ou `app/composables/useExpenses.ts`.
- **Decisão adotada:** nenhuma funcionalidade biométrica é adicionada ao módulo de despesas (alinhado à remoção global de biometria em `00-overview.md` §7.1).

---

## 8. Acessibilidade e Desempenho

1. **Alvos de toque (`>= 44×44 px` / `48px` no padrão cabine):**
   - Pílulas de filtro em `ExpensesCategoryBar`: `min-h-11` (`44px`) em `< md`.
   - Chips de categoria em `ExpenseFormBody`: `min-h-12` (`48px`) em `grid-cols-2`.
   - Inputs (`date`, `text`, `number`), `<select>` e `AppUnitInput`: `min-h-12` (`48px`) em `< sm`/`< md`.
   - Botões de card (`Editar`, `Excluir`) em `ExpensesMobileList` e ações do modal/sheet (`Cancelar`, `Salvar`): `min-h-11` (`44px`) / `min-h-12` (`48px`).
2. **Prevenção de auto-zoom no iOS Safari:**
   - Todos os `<input>` e `<select>` (`expense-category-select`, `expense-date-input`, `expense-description-input`, `expense-liters-input`, `expense-amount-input`, `expense-payment-select`, `expense-receipt-input`) aplicam `text-base sm:text-sm` (`16px` no smartphone).
   - Campos numéricos configuram `inputmode="decimal"` (`amountReais` e `fuelLiters`).
3. **Semântica, teclado e contraste (`vuejs-accessibility`):**
   - Chips de categoria mobile usam `<fieldset>`/`<legend>` e `type="button"` com `:aria-pressed`.
   - Pílulas de filtro preservam `:aria-pressed="activeCategory === option.value"`.
   - Botões de editar/excluir em `ExpensesMobileList` possuem `:aria-label` descritivo com o nome do estabelecimento.
   - `AppResponsiveOverlay` preserva foco inicial no drawer/modal, fechamento por `Escape` e retorno de foco ao gatilho; contraste mínimo `>= 4.5:1` sobre `#141416`/`#1d1d20` (`text-white` / `text-asphalt-bg` sobre `bg-expense-blue` `#7aa8ff`).
4. **Desempenho e Hidratação SSR:**
   - Alternância `ExpensesMobileList` (`md:hidden`) vs `ExpensesDataTable` (`hidden md:block`) e chips (`md:hidden`) vs `<select>` (`hidden md:block`) feita 100% via CSS Tailwind sem `window.innerWidth` no SSR.
   - Sem bibliotecas extras de virtualização inicialmente; se o volume mensal ultrapassar centenas de itens no mobile no futuro, pode-se aplicar paginação incremental leve mantendo o DOM enxuto.

---

## 9. Estratégia de Testes

### 9.1 Testes Unitários (`test/unit/`)

- **`expenses-offline.spec.ts` _(novo)_:**
  - Projeção otimista de criação, edição e exclusão sobre `readCache` mantendo ordenação e contadores `countsByCategory`.
  - Cálculo exato de `totalAmountReais` em centavos e `pricePerLiterReais` para combustível.
  - Projeção automática e remoção de despesas vinculadas (`combustivel` e `pedagio`) derivadas de viagens `create` / `update` / `delete` na outbox.
- **`expense.service.spec.ts` (evolução coordenada com `02`):** idempotência por `clientId` no `createExpense` e `CONFLICT` (`409`) no `updateExpense`/`deleteExpense` quando `expectedUpdatedAt` diverge.

### 9.2 Testes de Integração Nuxt (`test/nuxt/`)

- **`expense-modal.spec.ts` (preservação + ampliação):**
  - Preservar 100% dos cenários existentes (`Lançar Nova Despesa`, exigência e limpeza de `fuelLiters`, erros `400`, edição no `DefaultLayout`).
  - Adicionar casos cobrindo: seleção pelos chips `expense-category-chip-*`, abertura como `UDrawer` quando `matchMedia` simular `< 768px`, exibição do alerta offline e enfileiramento na outbox com toast `"Salvo localmente — será sincronizado quando houver conexão."`.
- **`expenses-page.spec.ts` (preservação + ampliação):**
  - Preservar todos os casos desktop existentes em `ExpensesDataTable`.
  - Adicionar casos cobrindo `ExpensesMobileList`: renderização dos cards `expense-card-*`, badge tipográfico por categoria, `ItemSyncBadge` (`Pendente` / `Conflito`), exibição de `Viagem #<id>`, bloqueio de edição/exclusão em despesa virtual de viagem pendente e fluxo de confirmação em 2 passos (`mobile-delete-expense-*` → `mobile-confirm-delete-expense-btn`).

### 9.3 Testes E2E (`test/e2e/expenses.spec.ts` — Desktop `1280×800` e Mobile `390×844`)

1. **Regressão Desktop (`1280×800`):** executar integralmente a suíte existente (`test/e2e/expenses.spec.ts`) garantindo zero quebra em `ExpensesDataTable`, `ExpensesCategoryBar` e `UModal`.
2. **Fluxo Completo Mobile (`390×844`):**
   - Navegar via `AppMobileBottomNav` para `/expenses`; verificar `scrollWidth <= clientWidth` (inclusive em `320×568`).
   - Verificar `ExpensesCategoryBar` com scroll horizontal sem quebrar layout e `ExpensesMobileList` visível com `ExpensesDataTable` oculta.
   - Abrir sheet (`UDrawer`) via `expenses-new-btn`, selecionar chip `Manutenção` (confirmando `fuelLiters` desabilitado), voltar para `Combustível`, preencher e salvar.
   - Testar exclusão mobile validando abertura da confirmação, cancelamento sem apagar e confirmação efetiva.
3. **Cenário Offline → Online (`context.setOffline(true/false)` em `390×844`):**
   - Desligar rede, lançar nova despesa de combustível e editar uma existente; confirmar atualização imediata de `TODAS (N)` e `Combustível (N)` + `ItemSyncBadge` `Pendente`, mantendo dados após `page.reload()`.
   - Restaurar rede, aguardar drenagem automática da outbox e confirmar persistência única no SQLite (zero duplicidade).

---

## 10. Gates da CONSTITUTION Aplicáveis

| Gate                                     | Verificação Crítica nesta Spec                                                                                                                                                                                                                                                                                                                                             |
| :--------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **G1** (`format:check`)                  | Formatação Prettier em `.vue` e `.ts`, ordenação de classes Tailwind v4.                                                                                                                                                                                                                                                                                                   |
| **G2 / G4** (`lint` — `max-warnings 0`)  | `ExpenseFormModal.vue <= 250`L (extraindo `ExpenseFormBody.vue`); `useExpenses.ts <= 300`L e `app/utils/expenses.ts <= 300`L (extraindo `app/utils/expenses-offline.ts`); `vuejs-accessibility`; `better-tailwindcss` sem classes inválidas/conflitantes; `components/**` sem `$fetch`/`useFetch`/`useAsyncData`/`useApiFetch`; sem `z.object(` fora de `shared/schemas/`. |
| **G3** (`typecheck`)                     | `vue-tsc` strict com `exactOptionalPropertyTypes` e `noUncheckedIndexedAccess` (atenção a `syncStatusById[expense.id]` e `EXPENSE_CATEGORY_MOBILE_BADGE`).                                                                                                                                                                                                                 |
| **G5** (`dup:check`)                     | `jscpd <= 3%` — reutilizar helpers de `app/utils/expenses.ts`, `app/utils/formatters.ts` e `#shared/utils/units` sem duplicar formatação entre `ExpensesDataTable` e `ExpensesMobileList`.                                                                                                                                                                                 |
| **G6** (`unused:check`)                  | Todos os novos arquivos/exports (`ExpenseFormBody`, `ExpensesMobileList`, `expenses-offline.ts`) importados e usados sem código morto.                                                                                                                                                                                                                                     |
| **G7 / G8** (`deps:check` / `test:arch`) | `ExpensesMobileList`, `ExpenseFormBody` e `ExpenseFormModal` não importam composables de I/O HTTP diretamente; `app/` não importa `server/`.                                                                                                                                                                                                                               |
| **G9** (`test:coverage`)                 | Cobertura `>= 90%` em `ExpenseFormBody.vue`, `ExpensesMobileList.vue`, `expenses-offline.ts` e trechos alterados de `useExpenses.ts`.                                                                                                                                                                                                                                      |
| **G10** (`build`)                        | `npm run build` sem erros de SSR ou resolução de chunks com `@vite-pwa/nuxt`.                                                                                                                                                                                                                                                                                              |
| **G12** (`secrets:check`)                | Nenhum token, chave ou dado sensível em código ou mocks de teste.                                                                                                                                                                                                                                                                                                          |
| **G13** (`test:e2e`)                     | Suíte E2E verde em `1280×800` e `390×844` (incluindo offline/sync).                                                                                                                                                                                                                                                                                                        |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### Critérios de Aceite

- [ ] `ExpenseFormModal.vue` refatorado com extração de `ExpenseFormBody.vue` (ambos `< 250` linhas), usando `AppResponsiveOverlay` (`UDrawer` `< md`, `UModal` `>= md`) sem criar nova rota.
- [ ] Mobile (`< md`) exibe chips táteis `>= 48px` para todas as 6 categorias oficiais + valor `R$` em destaque; desktop (`>= md`) mantém `<select data-testid="expense-category-select">` e layout atual sem regressões.
- [ ] `ExpensesCategoryBar.vue` suporta scroll horizontal suave no mobile com pílulas `>= 44px` e preserva os contadores dinâmicos `TODAS (N)` e das 6 categorias.
- [ ] `ExpensesDataTable.vue` permanece intacta em `hidden md:block`; `ExpensesMobileList.vue` (`md:hidden`) exibe cards com badge tipográfico por categoria, `Viagem #<id>`, `ItemSyncBadge`, litros/R$/L, pagamento/comprovante e confirmação explícita antes de excluir.
- [ ] `useExpenses.ts` + `app/utils/expenses-offline.ts` validam via `expensePayloadSchema`, gravam na `outbox` offline (`clientId`, `localTempId`, `expectedUpdatedAt`), aplicam coalescência, projetam despesas vinculadas de viagens pendentes, recalculam `summary` em centavos e tratam `409 Conflict`.
- [ ] Zero overflow horizontal em `320px`, `390px`, `768px`, `1024px` e `1280px`; inputs com `text-base sm:text-sm`; `npm run quality` 100% verde na fase de implementação.

### Dependências de Outras Specs

- **`01-fundacao-responsiva.md`:** fornecimento de `AppResponsiveOverlay.vue`, `AppUnitInput.vue` responsivo (`min-h-12 sm:min-h-10`, `text-base sm:text-sm`), tokens `shadow-blue-glow` / `pt-safe` / `pb-safe` e shell `default.vue`.
- **`02-offline-sincronizacao.md`:** fornecimento de `ItemSyncBadge.vue`, `useNetworkStatus.ts`, `useOfflineStorage.ts`, `useOfflineOutbox.ts`, `shared/schemas/sync.schema.ts` e extensões idempotentes/concorrência otimista em `server/api/expenses/*`, `ExpenseService`, `ExpenseRepository` e `server/database/schema.ts`.
- **`07-viagens.md`:** estrutura equivalente das viagens na `outbox` para que `expenses-offline.ts` projete despesas vinculadas de viagens pendentes usando o mesmo formato de `TripPayloadInput`.
- **`09-configuracoes.md`:** `OfflineSyncCard.vue` para resolução manual de itens de despesa em status `erro` ou `conflito` (`409`).

### Pontos em Aberto

1. **Reuso puro de `classifyReceiptBadge`:** hoje declarada em `server/services/expense.service.ts` (`L35`); na implementação da Fase 2, avaliar mover essa função pura para `shared/schemas/expense.schema.ts` ou `shared/utils/` para reutilizá-la em `app/utils/expenses-offline.ts` e no backend evitando qualquer duplicação pelo Gate G5 (`jscpd`).
2. **Submissão via `#footer` do `AppResponsiveOverlay` em `happy-dom`:** validar na implementação que `<UButton type="submit" :form="formId">` no slot `#footer` dispara o `@submit` do `<UForm>` tanto no Chromium quanto em `happy-dom` (caso `happy-dom` não associe `:form` externo ao `<form>`, acionar `formBodyRef?.submit()` apenas como fallback sem duplicar submit em browsers reais).
3. **Cache offline quando a página abre filtrada por categoria:** confirmar se `useExpenses` deve disparar prefetch complementar com `category=todas` apenas no cliente online caso `readCache` do mês ainda não exista, garantindo troca livre entre as 6 categorias após perda súbita de sinal.

---

## Sugestões Futuras (Fora de Escopo)

Itens presentes apenas em `estrada-plus-prototype.html` e deliberadamente mantidos **fora** desta entrega:

1. **Foto do Cupom Fiscal / Scanner OCR (`L999–1006`):** bloco pontilhado com ícone de câmera e badge `"Anexado (1 foto)"` na Tela 6. O sistema mantém exclusivamente o campo textual `receiptReference` (`NF-e` / `Extrato` / simples), sem upload de imagem nem armazenamento de blobs no SQLite ou IndexedDB.
2. **Redução para 4 categorias e rótulos alternativos de pagamento (`L952–964`, `L992–995`):** o protótipo lista apenas 4 chips (`Diesel / Arla`, `Borracharia`, `Mecânica / Peças`, `Alimentação`, omitindo `Pedágios` e `Outras`) e opções ilustrativas como `Pamcard` e `Cartão de Crédito Pessoal`. Mantemos integralmente as 6 categorias e os 5 meios de pagamento oficiais de `shared/types/domain.ts`.
