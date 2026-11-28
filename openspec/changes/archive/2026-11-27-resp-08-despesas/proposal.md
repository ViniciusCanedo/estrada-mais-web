# Proposal: Despesas Responsivas e Offline-First (Spec 08)

## Why

O Diário Contábil de Despesas (`/expenses`) precisa adaptar filtros por categoria, tabela e modal de lançamento para viewports mobile (`375px`), além de suportar leitura em cache (`readCache`) e mutações offline via `useOfflineOutbox`.

## What Changes

- `app/utils/expenses-offline.ts` & `app/composables/useExpenses.ts`: cache offline de despesas por motorista/mês/categoria, overlay de itens da outbox (`ItemSyncBadge`) e enfileiramento offline para criar/editar/excluir despesas.
- `app/pages/expenses.vue`: cabeçalho responsivo (`text-2xl sm:text-3xl`).
- `app/components/expenses/ExpensesCategoryBar.vue`: layout mobile-first (`flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`), pills táteis (`min-h-9`), botão `+ Nova Despesa` full-width em `< sm` (`min-h-11 w-full sm:w-auto`).
- `app/components/expenses/ExpenseMobileCard.vue` & `ExpensesDataTable.vue`: cards mobile (`md:hidden`) com `<ItemSyncBadge>` e ações `min-h-11 min-w-11`, mantendo tabela desktop em `hidden md:block`.
- `app/components/expenses/ExpenseFormModal.vue` & `ExpenseFormFields.vue`: migração para `<AppResponsiveOverlay>`, campos `min-h-11` e rodapé responsivo (`flex-col-reverse sm:flex-row`).
