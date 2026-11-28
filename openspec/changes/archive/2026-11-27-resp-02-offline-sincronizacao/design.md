## Context

O Estrada+ usa SSR (`node-server`) com Nuxt 4, `nuxt-security` e SQLite (`better-sqlite3` via Drizzle ORM). Para operar sem rede na rodovia sem perder dados nem duplicar registros no servidor, precisamos combinar cache de App Shell via `@vite-pwa/nuxt`, armazenamento estruturado em IndexedDB via `idb`, fila de saída (`outbox`) com coalescência e backoff, além de suporte idempotente e versionamento otimista no backend.

## Goals / Non-Goals

**Goals:**

- Garantir instalação PWA e cache de App Shell/assets/fontes com `@vite-pwa/nuxt` compatível com `nuxt-security` CSP.
- Isolar `readCache`, `outbox` e `sessionSnapshot` por `driverId` no IndexedDB `estrada-mais-offline`.
- Garantir idempotência (`clientId` UUID v4 + índice único `(driver_id, client_id)`) e detecção de conflito `409 Conflict` (`expectedUpdatedAt` em `PUT` e `DELETE ?expectedUpdatedAt=...`).
- Corrigir o registro múltiplo de listeners de rede criando um singleton em `useNetworkStatus.ts`.
- Preservar sessão autenticada offline via `sessionSnapshot` quando `/api/auth/me` falhar por rede (sem mascarar `401`/`403` reais).

**Non-Goals:**

- Adaptação visual de páginas individuais (`/login`, `/trips`, `/expenses`, `/settings`, `/`, `/reports/print`).

## Decisions

1. **`idb` + composable nativo `useNetworkStatus.ts` em vez de `Dexie` / `@vueuse/nuxt`:** `idb` tem ~1.2 kB, licença ISC e tipagem estrita `DBSchema`; `useNetworkStatus.ts` centraliza listeners em módulo com contador de referências e lock em memória para `drainOutbox()`, evitando múltiplos timers.
2. **Idempotência no `POST` e Concorrência Otimista no `PUT`/`DELETE`:** índice único `(driver_id, client_id)` permite múltiplos `NULL` no SQLite sem quebrar registros antigos/seed. No `PUT`/`DELETE`, `expectedUpdatedAt` é comparado em transação antes da escrita; divergência lança `DomainError('CONFLICT', ..., { serverSnapshot })`.
3. **Validação de `DELETE` via query string (`?expectedUpdatedAt=...`):** evita descarte de body em `DELETE` por proxies HTTP e atende `test/arch/layers.spec.ts` com `getValidatedQuery(event, expectedUpdatedAtQuerySchema.parse)`.

## Risks / Trade-offs

- **Conflito de CSP do `nuxt-security` com Service Worker / Manifest:** mitigado liberando `workerSrc: ["'self'"]` e `manifestSrc: ["'self'"]` em `nuxt.config.ts`.
- **Ambiente `happy-dom` / Node sem IndexedDB nativo nos testes:** mitigado injetando/mockando `IDBFactory` ou camada de storage nos testes unitários/Nuxt com limpeza determinística entre casos.
