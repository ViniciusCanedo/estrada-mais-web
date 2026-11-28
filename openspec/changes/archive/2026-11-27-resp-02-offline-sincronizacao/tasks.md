## 1. PWA, Ícones, Schemas Zod e Banco de Dados

- [x] 1.1 Gerar ícones PWA `192×192` e `512×512` em `public/` e configurar `@vite-pwa/nuxt` + diretivas CSP (`worker-src 'self'`, `manifest-src 'self'`) em `nuxt.config.ts`
- [x] 1.2 Criar `shared/schemas/sync.schema.ts` e estender `trip.schema.ts` e `expense.schema.ts` com `clientId` e `expectedUpdatedAt` opcionais
- [x] 1.3 Adicionar `clientId` e índices únicos `(driver_id, client_id)` em `trips` e `expenses` em `server/database/schema.ts` e gerar migration via `npm run db:generate`

## 2. Backend: Idempotência e Concorrência Otimista (409 Conflict)

- [x] 2.1 Estender `DomainError` e `handleServiceError` em `server/utils/domain-error.ts` para suportar `details` (`serverSnapshot`)
- [x] 2.2 Atualizar `TripRepository`, `ExpenseRepository`, `TripService`, `ExpenseService` e endpoints `DELETE` (`?expectedUpdatedAt=...`) para idempotência e `409 Conflict`

## 3. Front-end Offline: IndexedDB, Outbox, Rede, Sessão e Badges

- [x] 3.1 Criar `app/composables/useOfflineStorage.ts` (`idb` `estrada-mais-offline`: `sessionSnapshot`, `readCache`, `outbox`)
- [x] 3.2 Criar `app/composables/useOfflineOutbox.ts` (5 estados, FIFO, coalescência, backoff exponencial, drenagem e resolução de conflitos)
- [x] 3.3 Criar `app/composables/useNetworkStatus.ts` (singleton de rede/visibilidade/timer) e integrá-lo a `useTelemetrySync.ts`
- [x] 3.4 Atualizar `useAuthSession.ts` e `app/middleware/auth.global.ts` para `sessionSnapshot` offline e distinção entre erro de rede e `401`/`403`
- [x] 3.5 Evoluir `TelemetrySyncBadge.vue` (`pendingCount`, `conflictCount`, `isSyncing`, `testId`) e criar `app/components/ui/ItemSyncBadge.vue`

## 4. Testes e Quality Gate

- [x] 4.1 Criar `test/unit/sync-outbox.spec.ts` e `test/unit/sync-conflict.service.spec.ts`
- [x] 4.2 Criar `test/nuxt/offline-auth.spec.ts` cobrindo sessão offline, `useNetworkStatus` singleton e `TelemetrySyncBadge`/`ItemSyncBadge`
- [x] 4.3 Executar `npm run quality` e garantir saída 100% verde
