# Proposal: Viagens Responsivas e Offline-First (Spec 07)

## Why

O módulo de Viagens (`/trips`) precisa funcionar em mobile (`375px`) sem overflow horizontal, com alvos táteis `min-h-11`, cards mobile dedicados no lugar de tabela larga, modais via `AppResponsiveOverlay` (Bottom Sheet em mobile) e suporte completo a leitura em cache (`readCache`) + mutações offline via `useOfflineOutbox`.

## What Changes

- `app/utils/trips-offline.ts` & `app/composables/useTrips.ts`: cache offline de viagens por motorista/mês/período, overlay de itens da outbox (`ItemSyncBadge`) e enfileiramento offline para criar/editar/excluir viagens.
- `app/pages/trips.vue`: cabeçalho responsivo (`text-2xl sm:text-3xl`).
- `app/components/trips/TripsFilterBar.vue`: layout mobile-first (`w-full sm:w-64`, `min-h-11`, botão `+ Nova Viagem` `w-full sm:w-auto`).
- `app/components/trips/TripMobileCard.vue` & `TripsDataTable.vue`: lista de cards em `< md` (`md:hidden`) + resumo mobile e tabela desktop (`hidden md:block`), preservando todos os `data-testid`s e exibindo `<ItemSyncBadge>`.
- `app/components/trips/TripFormModal.vue`, `TripFormFields.vue` & `TripDeleteModal.vue`: uso de `<AppResponsiveOverlay>` e botões de rodapé responsivos (`min-h-11`), mantendo cada `.vue <= 250` linhas.
