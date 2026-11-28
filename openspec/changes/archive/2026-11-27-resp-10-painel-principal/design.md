# Design: Painel Principal Responsivo (Spec 10)

- `useDashboard.ts` salva o payload em `readCache` (`dashboard`, `selectedMonth`) e serve como fallback sem quebrar SSR nem `refresh()`.
- `RecentTripsTableCard.vue` e `RecentExpensesTableCard.vue` mantêm os `data-testid="recent-trip-row"` / `recent-expense-row` na tabela desktop (`hidden sm:table`) e usam listas compactas em `sm:hidden`.
