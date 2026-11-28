## ADDED Requirements

### Requirement: Viagens responsivas em cards mobile, overlay adaptativo e operação offline (RN-RESP-TRIP-01)

A página `/trips` e seus componentes SHALL adaptar filtros, listagem e modais para viewports mobile (`< 768px`) utilizando `TripMobileCard.vue` em `md:hidden`, tabela desktop em `hidden md:block` e `<AppResponsiveOverlay>` em `TripFormModal.vue` e `TripDeleteModal.vue`. O composable `useTrips.ts` MUST persistir `readCache` em IndexedDB, aplicar overlay de itens pendentes/erro/conflito da outbox (`ItemSyncBadge`) e enfileirar criações, edições e exclusões quando `!isOnline` ou em falha de rede.

#### Scenario: Cadastro e visualização de viagens em mobile e offline

- **WHEN** o motorista acessa `/trips` em viewport mobile (`375px`) ou registra/edita uma viagem offline
- **THEN** a barra de filtros e os cards empilham sem overflow horizontal, os modais abrem como Bottom Sheet em `< 768px`, e a viagem pendente é exibida com `<ItemSyncBadge>` aguardando sincronização
