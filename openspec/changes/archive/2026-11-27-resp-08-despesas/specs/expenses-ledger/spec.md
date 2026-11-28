## ADDED Requirements

### Requirement: Diário de despesas responsivo em cards mobile, overlay adaptativo e operação offline (RN-RESP-EXP-01)

A página `/expenses` e seus componentes SHALL adaptar barra de categorias, listagem e modal de lançamento para mobile (`< 768px`) com `ExpenseMobileCard.vue` (`md:hidden`), tabela desktop (`hidden md:block`) e `<AppResponsiveOverlay>` em `ExpenseFormModal.vue`. O composable `useExpenses.ts` MUST persistir `readCache` em IndexedDB, aplicar overlay da outbox (`ItemSyncBadge`) e enfileirar criações, edições e exclusões quando offline.

#### Scenario: Lançamento e visualização de despesas em mobile e offline

- **WHEN** o motorista acessa `/expenses` em viewport `375px` ou lança/edita uma despesa sem conexão
- **THEN** os filtros e cards empilham sem overflow horizontal, o modal abre como Bottom Sheet em `< 768px`, e a despesa pendente exibe `<ItemSyncBadge>` aguardando sincronização
