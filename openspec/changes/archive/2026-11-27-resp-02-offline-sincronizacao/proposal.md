## Why

Motoristas autônomos enfrentam trechos rodoviários sem sinal de internet, mas atualmente o Estrada+ não possui Service Worker/PWA para cache do App Shell, não persiste dados nem mutações offline no navegador, derruba a sessão autenticada em falhas de rede durante `fetchSession()`, e suas APIs de Viagens e Despesas não suportam idempotência (`clientId`) nem controle de concorrência otimista (`expectedUpdatedAt` / `409 Conflict`).

## What Changes

- Instalar e configurar `@vite-pwa/nuxt` (Workbox, Web Manifest, precache de assets, `NetworkFirst` para documentos HTML e `NetworkOnly` para `/api/auth/*`, `/api/reports/csv` e mutações) com diretivas CSP compatíveis em `nuxt-security` (`worker-src 'self'`, `manifest-src 'self'`) e ícones PWA `192×192` e `512×512`.
- Instalar `idb` (ISC) e criar `app/composables/useOfflineStorage.ts` para gerenciar o banco IndexedDB `estrada-mais-offline` (`sessionSnapshot`, `readCache`, `outbox`) com isolamento por `driverId` e retenção LRU.
- Criar `shared/schemas/sync.schema.ts` e estender `trip.schema.ts` e `expense.schema.ts` com `clientId` (UUID v4) e `expectedUpdatedAt` (ISO datetime).
- Adicionar `client_id` + índices únicos compostos `(driver_id, client_id)` em `trips` e `expenses` (`server/database/schema.ts`) com migration gerada via `npm run db:generate`.
- Evoluir `DomainError` (`details`), `TripRepository`/`ExpenseRepository`, `TripService`/`ExpenseService` e endpoints `DELETE` (`?expectedUpdatedAt=...`) para idempotência no `POST` e detecção de conflito `409` no `PUT`/`DELETE`.
- Criar `app/composables/useOfflineOutbox.ts` (5 estados canônicos, FIFO, coalescência, backoff exponencial) e `app/composables/useNetworkStatus.ts` (singleton de rede/visibilidade/timer integrado a `useTelemetrySync.ts`).
- Evoluir `useAuthSession.ts` e `auth.global.ts` para persistir/restaurar `sessionSnapshot` em falha de rede offline e diferenciar erro de conexão de HTTP `401`/`403` real.
- Evoluir `TelemetrySyncBadge.vue` (props `pendingCount`, `conflictCount`, `isSyncing`, `testId`) e criar `ItemSyncBadge.vue`.
- **Non-Goals:** Não inclui UI de lista/cards ou formulários específicos de `/trips`, `/expenses`, `/settings` (`OfflineSyncCard`), `/` ou `/reports/print` (specs `07`–`11`).

## Capabilities

### New Capabilities

- `offline-sync`: Infraestrutura transversal offline-first com PWA/Workbox, IndexedDB isolado por motorista, fila outbox com 5 estados canônicos, coalescência e backoff exponencial, detecção singleton de rede, fallback de sessão offline, idempotência por `clientId` e controle de concorrência otimista (`409 Conflict`).

### Modified Capabilities

<!-- Nenhuma capacidade existente alterada diretamente além da extensão transversal em offline-sync -->

## Impact

- Dependências: `idb` e `@vite-pwa/nuxt` em `package.json` (`--save-exact`).
- Banco & Backend: `server/database/schema.ts`, `server/database/migrations/*`, `server/utils/domain-error.ts`, `server/repositories/trip.repository.ts`, `expense.repository.ts`, `server/services/trip.service.ts`, `expense.service.ts`, `server/api/trips/[id].delete.ts`, `server/api/expenses/[id].delete.ts`.
- Shared & Front-end: `shared/schemas/sync.schema.ts`, `trip.schema.ts`, `expense.schema.ts`, `nuxt.config.ts`, `public/pwa-*.png`, `app/composables/useOfflineStorage.ts`, `useOfflineOutbox.ts`, `useNetworkStatus.ts`, `useTelemetrySync.ts`, `useAuthSession.ts`, `app/middleware/auth.global.ts`, `app/components/layout/TelemetrySyncBadge.vue`, `app/components/ui/ItemSyncBadge.vue`.
- Testes: `test/unit/sync-outbox.spec.ts`, `test/unit/trip.service.spec.ts`, `test/unit/expense.service.spec.ts`, `test/nuxt/offline-auth.spec.ts`.
