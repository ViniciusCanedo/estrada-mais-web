# Design: Despesas Responsivas e Offline-First (Spec 08)

- `ExpenseRecord` estende `ExpenseDto` com `syncStatus?: OutboxStatus` e `outboxId?: string`.
- `ExpenseFormModal.vue` extrai `ExpenseFormFields.vue` para manter ambos `<= 250` linhas.
- `ExpensesDataTable.vue` renderiza `ExpenseMobileCard.vue` em `md:hidden` e preserva `#full-expenses-table` (`data-testid="expenses-table"`) em `hidden md:block`.
