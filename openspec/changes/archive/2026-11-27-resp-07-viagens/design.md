# Design: Viagens Responsivas e Offline-First (Spec 07)

- `TripRecord` estende `TripDto` com `syncStatus?: OutboxStatus` e `outboxId?: string` opcionais para manter retrocompatibilidade com componentes e testes existentes.
- `TripFormModal.vue` delega os campos de formulário para `TripFormFields.vue` para respeitar o limite `max-lines <= 250` por `.vue`.
- `TripsDataTable.vue` mantém a tabela desktop em `hidden md:block` e renderiza `TripMobileCard.vue` em `md:hidden` sem duplicar `data-testid="trip-row"` no DOM mobile (usa `data-testid="trip-mobile-card"`).
