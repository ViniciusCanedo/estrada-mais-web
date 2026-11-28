## ADDED Requirements

### Requirement: PWA, Service Worker e Manifest compatíveis com nuxt-security (RN-OFF-01)

O sistema SHALL configurar `@vite-pwa/nuxt` em `nuxt.config.ts` com Web App Manifest (`name: 'Estrada+ | Telemetria & Custos'`, `short_name: 'Estrada+'`, `theme_color: '#141416'`, `background_color: '#141416'`, `display: 'standalone'`, `lang: 'pt-BR'`, ícones `192×192` e `512×512`), precache de assets estáticos e fontes, `NetworkFirst` para documentos HTML das rotas do app e `NetworkOnly` para `/api/auth/*`, `/api/reports/csv` e mutações (`POST`/`PUT`/`DELETE`), liberando `worker-src 'self'` e `manifest-src 'self'` na CSP do `nuxt-security`.

#### Scenario: Build de produção gera manifest e service worker sem violação de CSP

- **WHEN** `npm run build` é executado com `@vite-pwa/nuxt` e `nuxt-security`
- **THEN** o build conclui sem erros, gera o manifesto PWA e o script de service worker, e os headers CSP permitem `worker-src 'self'` e `manifest-src 'self'`

### Requirement: Armazenamento IndexedDB isolado por motorista e fila Outbox com coalescência (RN-OFF-02)

O composable `app/composables/useOfflineStorage.ts` SHALL gerenciar o banco IndexedDB `estrada-mais-offline` (`sessionSnapshot`, `readCache`, `outbox`) via `idb` isolando registros por `driverId`. O composable `app/composables/useOfflineOutbox.ts` MUST validar mutações com schemas Zod de `#shared/schemas/` antes de gravar, suportar os 5 estados canônicos (`pendente`, `sincronizando`, `sincronizado`, `erro`, `conflito`), aplicar coalescência (`create+update`, `create+delete`, `update+update`, `update+delete`), backoff exponencial (`MAX_RETRIES = 5`), drenagem FIFO e resolução manual de conflitos (`overwrite_server` / `keep_server`).

#### Scenario: Coalescência de operações na outbox e backoff exponencial

- **WHEN** um item `create` pendente recebe um `update` e depois um `delete` offline, e outro item sofre falhas transitórias `5xx`
- **THEN** `create+update` preserva o mesmo `clientId` e `localTempId`, `create+delete` remove o item da fila sem envio futuro, e falhas transitórias agendam backoff exponencial até o limite `MAX_RETRIES = 5`

### Requirement: Idempotência por clientId e concorrência otimista 409 Conflict na API (RN-OFF-03)

O schema do banco (`server/database/schema.ts`) SHALL incluir `client_id` com índice único composto `(driver_id, client_id)` em `trips` e `expenses` via migration gerada. Os serviços `TripService` e `ExpenseService` MUST retornar o DTO existente quando `POST` receber `clientId` já registrado para o mesmo `driverId`, e lançar `DomainError('CONFLICT', ..., { serverSnapshot })` (HTTP `409`) quando `PUT` ou `DELETE` informar `expectedUpdatedAt` divergente do `updatedAt` atual no SQLite.

#### Scenario: Criação idempotente e detecção de conflito 409 em edição/exclusão

- **WHEN** `POST /api/trips` ou `POST /api/expenses` é chamado duas vezes com o mesmo `clientId`, e posteriormente `PUT` ou `DELETE ?expectedUpdatedAt=...` envia timestamp desatualizado
- **THEN** a segunda chamada `POST` retorna o mesmo registro sem duplicar linhas no SQLite, e o `PUT`/`DELETE` desatualizado retorna HTTP `409` com `data.serverSnapshot`

### Requirement: Singleton de rede, fallback de sessão offline e badges de sincronização (RN-OFF-04)

O composable `app/composables/useNetworkStatus.ts` SHALL manter um único registro de listeners (`online`, `offline`, `visibilitychange`) e timer periódico no cliente, acionando a drenagem da outbox ao recuperar conexão. O composable `useAuthSession.ts` e `app/middleware/auth.global.ts` MUST persistir `sessionSnapshot` (sem dados sensíveis) no IndexedDB e restaurar a sessão em falha de rede offline, enquanto deslogam normalmente em `401`/`403` real. Os componentes `TelemetrySyncBadge.vue` e `ItemSyncBadge.vue` MUST exibir os estados de conectividade e os 5 status canônicos da outbox.

#### Scenario: Sessão preservada em falha de rede offline e encerrada em 401 real

- **WHEN** `fetchSession()` falha por ausência de rede com `sessionSnapshot` salvo vs. falha com HTTP `401`
- **THEN** na falha de rede o usuário permanece autenticado via `sessionSnapshot`, enquanto no `401` real a sessão e o snapshot são limpos e redirecionados para `/login`
