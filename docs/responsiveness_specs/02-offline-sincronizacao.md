# 02 — Especificação Transversal: Offline-First e Sincronização (`offline-sincronizacao`)

> **Dona de:** Configuração PWA (`@vite-pwa/nuxt`), armazenamento IndexedDB (`idb`), `shared/schemas/sync.schema.ts` _(novo)_, `useNetworkStatus.ts` _(novo)_, `useOfflineStorage.ts` _(novo)_, `useOfflineOutbox.ts` _(novo)_, evolução de `useTelemetrySync.ts`, `useAuthSession.ts`, `app/middleware/auth.global.ts`, `TelemetrySyncBadge.vue` e `ItemSyncBadge.vue` _(novo)_, além das extensões idempotentes/versionadas na API e Drizzle.
> **Escopo aprovado:** Outbox offline obrigatória para **Viagens** (`create`, `update`, `delete`) e **Despesas** (`create`, `update`, `delete`). Formulários de `/settings` operam em **modo somente leitura** quando offline.

---

## 1. Capacidade Offline do App (PWA + Service Worker)

### 1.1 Escolha de Módulo e Justificativa (§7 da Constituição)

- **Módulo escolhido:** `@vite-pwa/nuxt` (consultado via MCP `nuxt` `get-module` `vite-pwa-nuxt`), licença **MIT**, compatível com Nuxt `>=3.6.5` (incluindo Nuxt 4.6.2), baseado em **Workbox**.
- **Justificativa §7:** Evita escrever manualmente lógica de precache, versionamento de caches, hash de assets Vite (`_nuxt/*`) e Web App Manifest, mantendo zero código customizado de service worker frágil e licença permitida (`MIT`).
- **Observação de arquitetura:** `@vueuse/nuxt` **não** será adicionado; a detecção de conectividade usa composable nativo próprio (`useNetworkStatus.ts`) de ~60 linhas, evitando dependência extra.

### 1.2 Estratégia de Cache (App Shell, Rotas, Fontes e API)

Configuração ilustrativa em `nuxt.config.ts`:

- **`registerType: 'autoUpdate'`** (ou prompt leve caso haja mutação em curso na outbox, evitando recarregar no meio de um formulário aberto).
- **Precache (`workbox.globPatterns`):** `'**/*.{js,css,html,ico,png,svg,webp,woff2}'` garantindo que todos os chunks do app shell, CSS Tailwind v4 e fontes `@nuxt/fonts` (`Oswald`, `Inter`, `JetBrains Mono`) fiquem disponíveis sem rede após o primeiro acesso.
- **Navegação de Rotas SSR (`runtimeCaching`):**
  - Como o Estrada+ usa SSR (`nuxt build` preset `node-server`) com rotas protegidas por `auth.global.ts`, configurar estratégia **`NetworkFirst`** (timeout curto `3s`) para documentos HTML das rotas operacionais (`/`, `/trips`, `/expenses`, `/settings`, `/reports/print`) e **`NetworkOnly`** para `/api/auth/*`, `/api/reports/csv` e todas as mutações (`POST`/`PUT`/`DELETE`).
  - As rotas `/api/trips`, `/api/expenses`, `/api/reports/dashboard` e `/api/settings` **não dependem apenas de cache HTTP do SW**: são persistidas de forma estruturada e tipada no **IndexedDB**, permitindo filtragem, ordenação, totalização e mesclagem otimista offline.
- **Compatibilidade com `nuxt-security`:** Garantir nas diretivas CSP de `nuxt.config.ts` que `worker-src 'self'` e `manifest-src 'self'` estejam liberados para registro do Service Worker e manifest PWA.
- **Manifest PWA:** `name: 'Estrada+ | Telemetria & Custos'`, `short_name: 'Estrada+'`, `theme_color: '#141416'`, `background_color: '#141416'`, `display: 'standalone'`, `lang: 'pt-BR'`, ícones `192×192` e `512×512` (maskable).

---

## 2. Armazenamento Local (IndexedDB)

### 2.1 Biblioteca Escolhida (§7)

- **Biblioteca:** `idb` (versão fixa no momento da implementação via `--save-exact`), licença **ISC**, tamanho minificado ~`1.2 kB`, API baseada em `Promise` com tipagem TypeScript estrita (`DBSchema`).
- **Motivo da escolha sobre `Dexie`:** Menor pegada de bundle (~`1.2 kB` vs ~`28 kB`), zero DSL paralela, controle explícito de `upgrade` e tipagem direta com `z.infer`.

### 2.2 Schema Local, Isolamento por Motorista e Migração

Nome do banco: `estrada-mais-offline` (`DB_VERSION = 1`).
**Regra de isolamento:** Todos os registros de `readCache` e `outbox` carregam `driverId: number` e índices compostos iniciados por `driverId`, impedindo vazamento de dados caso outro motorista entre no mesmo dispositivo.

| Object Store      | KeyPath                                                                  | Índices                                                                                                                               | Conteúdo Armazenado                                                                                                 |
| :---------------- | :----------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------ |
| `sessionSnapshot` | `key` (`'active'`)                                                       | —                                                                                                                                     | `{ key: 'active', user: SessionUser, savedAt: string, lastVerifiedAt: string }`                                     |
| `readCache`       | `cacheKey` (ex.: `driver:${id}:trips:${month}`, `driver:${id}:settings`) | `byDriver` (`driverId`), `byUpdatedAt` (`updatedAt`)                                                                                  | `{ cacheKey, driverId, resource: 'trips' \| 'expenses' \| 'dashboard' \| 'settings', scopeKey, payload, cachedAt }` |
| `outbox`          | `id` (`clientId` UUID v4)                                                | `byDriverStatus` (`[driverId, status]`), `byDriverCreated` (`[driverId, createdAt]`), `byEntity` (`[driverId, entityType, serverId]`) | Itens da fila de sincronização tipados conforme `syncOutboxItemSchema`                                              |

- **Versionamento e migração:** Toda evolução de schema incrementa `DB_VERSION` e executa migração idempotente no callback `upgrade(db, oldVersion, newVersion, tx)` de `openDB<EstradaOfflineDB>(...)` (verificando `db.objectStoreNames.contains(...)` antes de criar stores/índices). Em caso de erro irrecuperável de versão no cliente, recria apenas `readCache` preservando `outbox` ou exporta backup JSON de diagnóstico antes do reset.

---

## 3. Fila de Saída (Outbox)

### 3.1 Estrutura do Registro e Estados Canônicos

Cada operação pendente possui exatamente um dos **5 estados canônicos**:

- `pendente` → aguardando conexão ou próximo ciclo de backoff.
- `sincronizando` → requisição HTTP atualmente em voo (lock em memória contra disparo duplo).
- `sincronizado` → confirmada pelo servidor (retida até limpeza automática ou após reconciliação).
- `erro` → falhou por erro não transitório (`400`/`403`/`404` não-conflito) ou excedeu `MAX_RETRIES` aguardando ação manual/reenvio.
- `conflito` → servidor retornou `409 Conflict` com `serverSnapshot`; aguarda decisão manual do motorista.

```ts
// Assinatura ilustrativa (contrato completo em shared/schemas/sync.schema.ts)
export type OutboxStatus = 'pendente' | 'sincronizando' | 'sincronizado' | 'erro' | 'conflito'
export type OutboxEntityType = 'trip' | 'expense'
export type OutboxOperation = 'create' | 'update' | 'delete'

export interface OutboxItem {
  id: string // UUID v4 usado também como clientId na criação
  driverId: number
  entityType: OutboxEntityType
  operation: OutboxOperation
  localTempId?: number // negativo único (-1, -2...) para referenciar itens criados offline antes do ID SQLite
  serverId?: number // preenchido quando o registro já existe no servidor
  payload?: TripPayloadInput | ExpensePayloadInput
  expectedUpdatedAt?: string | null // timestamp ISO do snapshot no momento da edição/exclusão
  previousSnapshot?: TripDto | ExpenseDto | null // snapshot prévio completo (ex.: para deltas exatos no Dashboard/Relatório fora do Top 5)
  status: OutboxStatus
  retryCount: number
  nextRetryAt: string | null
  lastError: string | null
  conflictSnapshot?: TripDto | ExpenseDto | null
  createdAt: string
  updatedAt: string
}
```

### 3.2 Backoff Exponencial e Tentativas

- `MAX_RETRIES = 5`.
- Agenda de espera em falhas transitórias (`5xx`, timeout, queda de rede): `2s → 4s → 8s → 16s → 32s` (teto `60s`) com jitter aleatório de `±15%`.
- Ao atingir `retryCount >= 5`, o item passa para `erro` com botão manual **"Tentar novamente"** em `OfflineSyncCard.vue`. Ao recuperar rede (`online`), itens em `erro` por falha de rede têm `nextRetryAt` zerado para nova tentativa automática imediata.

### 3.3 Coalescência de Operações e Projeção Otimista

Antes de inserir um novo item na `outbox` para um registro identificado por `localTempId` ou `serverId`:

1. **`create` pendente + `update`:** atualiza o `payload` do próprio item `create` ainda `pendente` (mantendo o mesmo `clientId` UUID e o mesmo `localTempId` negativo).
2. **`create` pendente + `delete`:** remove o item `create` da outbox e apaga o item sintético do cache otimista (nada vai ao servidor).
3. **`update` pendente/erro + `update`:** substitui o `payload`, mantém o `expectedUpdatedAt` original e volta para `pendente` (`retryCount = 0`).
4. **`update` pendente/erro + `delete`:** converte para operação `delete` mantendo o `expectedUpdatedAt` original.
5. **Efeito colateral Viagem → Despesas vinculadas:**
   - Quando uma viagem é criada/editada/excluída offline, **apenas a operação da viagem entra na outbox**! As despesas automáticas de combustível (`combustivel`) e pedágio (`pedagio`) **não** são enfileiradas separadamente, pois `TripService` as cria/atualiza/exclui em cascata numa única transação SQLite no servidor.
   - Na UI (`useExpenses` e `useDashboard`), a camada de projeção local gera virtualmente essas despesas vinculadas a partir das viagens pendentes na outbox (usando `calculateTripTelematics` e as mesmas regras de `TripService`), garantindo que Despesas e Painel Principal reflitam imediatamente os gastos sem duplicar registros ao sincronizar.

---

## 4. Validação Offline com Schemas Zod (`shared/schemas/`)

- Conforme §1.9 e §2.3 da Constituição (e a regra `NO_ZOD_OBJECT_OUTSIDE_SCHEMAS_RULE` do ESLint), **nenhum `z.object(...)`** pode existir fora de `shared/schemas/`.
- **Reuso obrigatório:**
  - `TripFormModal` / `TripFormBody` validam via `tripPayloadSchema` (`#shared/schemas/trip.schema`) **antes** de chamar `createTrip` / `updateTrip` na outbox.
  - `ExpenseFormModal` / `ExpenseFormBody` validam via `expensePayloadSchema` (`#shared/schemas/expense.schema`) **antes** de enfileirar.
  - `useOfflineOutbox.ts` executa `.parse(...)` defensivo com o schema compartilhado antes de gravar no IndexedDB, impedindo que dados corrompidos entrem na fila local.
- **Novo arquivo `shared/schemas/sync.schema.ts`:** centraliza `outboxStatusSchema`, `outboxEntityTypeSchema`, `outboxOperationSchema`, `syncClientIdSchema` (`z.uuid()`), `syncConflictDetailSchema` e `outboxItemSchema`.

---

## 5. Detecção de Rede e Gatilhos de Sincronização

### 5.1 Correção do Singleton de Rede (`useNetworkStatus.ts`)

Na implementação atual, `useTelemetrySync.ts` registra listeners em `window` (`online`, `offline`, `focus`) e `setInterval(60_000)` **a cada componente montado** que o chama. Para evitar múltiplos timers concorrentes entre `AppSidebar`, `AppMobileTopBar` e `OfflineSyncCard`:

- `useNetworkStatus.ts` mantém **um único registro singleton por ciclo de vida no cliente** (via contador de referências em módulo ou registro único em plugin cliente `app/plugins/01.offline-sync.client.ts`).
- Expõe `isOnline`, `isSyncing`, `pendingCount`, `errorCount`, `conflictCount` e `triggerSync(reason)`.

### 5.2 Gatilhos Obrigatórios (Cross-Browser, incluindo Safari/iOS)

1. **Evento `window.addEventListener('online', ...)`:** marca `isOnline = true`, revalida sessão `/api/auth/me` (se pendente) e dispara `drainOutbox()`.
2. **Evento `window.addEventListener('offline', ...)`:** marca `isOnline = false` imediatamente.
3. **Evento `document.addEventListener('visibilitychange', ...)`:** quando `document.visibilityState === 'visible'`, verifica `navigator.onLine`, atualiza `/api/health` e drena itens elegíveis (`nextRetryAt <= now`).
4. **Retry periódico (`setInterval`, `60_000 ms`):** executa apenas quando `isOnline.value === true` e a aba está visível, consultando `/api/health` e processando itens pendentes cujo backoff expirou.
5. **Background Sync API (Melhoria Progressiva Opcional):**
   - Apenas se `'serviceWorker' in navigator && 'SyncManager' in window`, registra tag `'estrada-outbox-sync'` após enfileirar item offline.
   - **Nunca** depender exclusivamente de `SyncManager`, pois Safari / iOS WebKit não oferecem suporte confiável.

---

## 6. Contrato com a API e Mudanças nas Camadas (`AGENTS.md`)

Respeitando estritamente o fluxo unidirecional `server/api/**` → `server/services/**` → `server/repositories/**` → `server/database/**`:

### 6.1 Banco de Dados (`server/database/schema.ts` + Migration via `npm run db:generate`)

- Adicionar coluna opcional `clientId: text('client_id')` em `trips` e em `expenses`.
- Adicionar índices únicos compostos:
  - `uniqueIndex('trips_driver_client_id_unique').on(table.driverId, table.clientId)` (no SQLite, múltiplos valores `NULL` são permitidos em índice `UNIQUE`, preservando compatibilidade com dados existentes e seed).
  - `uniqueIndex('expenses_driver_client_id_unique').on(table.driverId, table.clientId)`.
- Gerar migration versionada obrigatória via `npm run db:generate` (sem editar manualmente `0000_unusual_agent_brand.sql`).

### 6.2 Schemas Compartilhados (`shared/schemas/`)

- **`shared/schemas/sync.schema.ts` _(novo)_:**
  - `clientIdSchema = z.uuid('Identificador de sincronização inválido.')`
  - `expectedUpdatedAtSchema = z.iso.datetime('Timestamp de versão inválido.')`
  - `expectedUpdatedAtQuerySchema = z.object({ expectedUpdatedAt: expectedUpdatedAtSchema.optional() })` _(para `DELETE` com validação via `getValidatedQuery`)_
  - `syncConflictDataSchema` (`entityType`, `serverUpdatedAt`, `serverSnapshot`).
- **`trip.schema.ts` & `expense.schema.ts`:**
  - `tripPayloadSchema` e `expensePayloadSchema` recebem campos opcionais:
    - `clientId: clientIdSchema.optional()`
    - `expectedUpdatedAt: expectedUpdatedAtSchema.optional()`
  - `tripDtoSchema` e `expenseDtoSchema` incluem `clientId: z.string().nullable().optional()` para correlação cliente/servidor.

### 6.3 Repositories (`server/repositories/`)

- **`trip.repository.ts`:**
  - `findByClientIdAndDriver(clientId: string, driverId: number): TripRow | undefined`
  - Em `updateWithLinkedExpenses` e `deleteByIdAndDriver`: aceitar `expectedUpdatedAt?: string` e executar leitura + verificação de versão + escrita dentro da mesma transação SQLite (`db.transaction`).
- **`expense.repository.ts`:**
  - `findByClientIdAndDriver(clientId: string, driverId: number): ExpenseRow | undefined`
  - Em `update` e `deleteByIdAndDriver`: verificação transacional quando `expectedUpdatedAt` estiver presente.

### 6.4 Services (`server/services/`) e Erros (`server/utils/domain-error.ts`)

- **`DomainError` (`server/utils/domain-error.ts`):** adicionar propriedade opcional `details?: Record<string, unknown>` (tipada, sem vazar SQL/stack) mapeada em `data: { code: error.code, ...error.details }` dentro de `handleServiceError`.
- **Idempotência no `POST` (`TripService.createTrip` / `ExpenseService.createExpense`):**
  - Se `input.clientId` for enviado, consultar `findByClientIdAndDriver(input.clientId, driverId)` antes de inserir. Se já existir, **retornar o DTO existente** sem duplicar viagem nem despesas vinculadas (retornando `200 OK` ou `201 Created`, ambos tratados como sucesso idempotente pelo cliente).
  - Tratar eventual corrida (`UNIQUE constraint failed` no SQLite) consultando novamente por `clientId` e devolvendo o registro vencedor.
- **Concorrência otimista no `PUT` / `DELETE`:**
  - Se `expectedUpdatedAt` for informado e `existing.updatedAt !== expectedUpdatedAt`, lançar `new DomainError('CONFLICT', 'Este registro foi alterado em outro dispositivo.', { serverSnapshot: toTripDto(existing) })` (HTTP `409 Conflict`).
  - Se `existing` não existir (`NOT_FOUND` `404`), o cliente sinaliza que o registro foi excluído no servidor.

### 6.5 Endpoints (`server/api/trips/*`, `server/api/expenses/*`) e Ordem de Envio

- Handlers permanecem **finos** (validam com `#shared/schemas/` via `readValidatedBody`, `getValidatedQuery` em `DELETE ?expectedUpdatedAt=...` e `getValidatedRouterParams` conforme `test/arch/layers.spec.ts`, evitando dependência de body em requisições `DELETE`, e delegam a 1 único método do service).
- **Ordem de envio na outbox:** FIFO estrito por `createdAt`, processando todas as operações de `trip` antes de eventuais operações independentes de `expense` quando ordenadas cronologicamente; falha em um item não impede o processamento de itens de outros registros independentes, mas bloqueia mutações subsequentes sobre o mesmo registro.
- **Tratamento por código HTTP:**
  - `2xx` → marca `sincronizado`, substitui `localTempId` pelo `id` real do servidor no cache e atualiza `readCache` + `refreshNuxtData`.
  - `401 Unauthorized` → pausa a drenagem da fila sem perder itens; solicita nova autenticação ao motorista.
  - `409 Conflict` → marca item como `conflito` gravando `conflictSnapshot` devolvido pelo servidor.
  - `400` / `403` / `404` → marca item como `erro` definitivo com a mensagem em `pt-BR` para revisão/descarte manual (não entra em loop de retry).
  - `5xx` / `429` / timeout / erro de rede → mantém `pendente`, incrementa `retryCount` e agenda `nextRetryAt` via backoff exponencial.

---

## 7. Estratégia de Conflitos (`409 Conflict`) e UX

- **Modelo adotado:** Concorrência otimista com **revisão manual simples** (sem sobrescrita silenciosa de dados financeiros ou de odômetro).
- **Quando ocorre:**
  1. Motorista edita/exclui offline uma viagem ou despesa usando `expectedUpdatedAt` do cache local.
  2. Enquanto esteve sem rede, o mesmo registro foi alterado em outro dispositivo (desktop ou outro navegador).
  3. Ao sincronizar, a API devolve HTTP `409` com `data.serverSnapshot`.
- **Fluxo de Resolução em `OfflineSyncCard.vue` (`/settings`, spec `09`):**
  - Exibe comparação resumida lado a lado: **"Sua versão offline"** (rota/descrição, valor, data) vs. **"Versão atual no servidor"** (última atualização + valores).
  - Duas ações explícitas (`min-h-11` cada):
    1. **`Sobrescrever com minha versão`:** Atualiza `expectedUpdatedAt` para `serverSnapshot.updatedAt`, redefine status para `pendente` (`retryCount = 0`) e dispara `drainOutbox()`. _(Caso o conflito seja em `DELETE` e o usuário confirme excluir, reenvia `DELETE` com novo `expectedUpdatedAt`)._
    2. **`Manter versão do servidor`:** Remove o item da outbox e atualiza o `readCache` local com `serverSnapshot`.

---

## 8. UX de Estado e Feedback Transversal

1. **`TelemetrySyncBadge.vue` (Sidebar e Drawer/TopBar):**
   - Evolui suas props adicionando `pendingCount?: number`, `conflictCount?: number`, `isSyncing?: boolean` e `testId?: string` (todos opcionais com defaults `0`/`false`/`'sync-status-indicator'` para não quebrar `test/nuxt/layout.spec.ts` e permitir instâncias de demonstração em `/design-system` sem duplicar `data-testid`).
   - Estados visuais:
     - `SYNC OK` (verde com `radar-pulse`, online + saudável + 0 pendências).
     - `SINCRONIZANDO...` (âmbar pulsante, enquanto drena a outbox).
     - `N PENDENTE(S)` (âmbar, quando offline ou aguardando envio com itens na fila).
     - `N CONFLITO(S) / ERRO` (vermelho `highway-red`, clicável para abrir `/settings#offline-sync`).
2. **`ItemSyncBadge.vue` _(novo)_:** Micro-pill exibida nos cards mobile e linhas das tabelas de Viagens/Despesas para itens locais/modificados (`Pendente`, `Sincronizando`, `Erro`, `Conflito`), oculta quando já sincronizado (exceto quando receber prop opcional `showSynced?: boolean` usada na vitrine de `/design-system`).
3. **Toasts em `default.vue` e páginas:**
   - Online com sucesso imediato: `"Viagem registrada com sucesso."` / `"Despesa lançada com sucesso."`
   - Salvo offline (enfileirado): `"Salvo localmente — será sincronizado quando houver conexão."` (cor `warning` / ícone `i-lucide-cloud-off`).
4. **Central de Sync em `/settings` (`OfflineSyncCard.vue` — dona spec `09`):** Lista detalhada de pendentes, erros e conflitos, espaço estimado em cache e botões `Sincronizar agora`, `Tentar novamente`, `Descartar` e resolução de conflito.

---

## 9. Limites, Riscos e Sessão Offline

1. **Armadilha de Sessão Offline (`useAuthSession.ts` + `auth.global.ts`):**
   - Hoje, `useAuthSession.fetchSession()` trata qualquer erro em `GET /api/auth/me` como usuário deslogado (`clearSessionState()`), expulsando o motorista para `/login` em cold-start sem rede e travando `hasLoadedSession = true`.
   - **Correção obrigatória:**
     - Gravar snapshot não-sensível `SessionUser` em IndexedDB (`sessionSnapshot`) no `login()`, em `setSessionUser()` e após `/api/auth/me` `200 OK` (nunca gravar senhas ou tokens!).
     - No `catch` de `fetchSession()`: distinguir HTTP `401`/`403` real (chama `clearSessionState()` + remove `sessionSnapshot`) de **erro de rede / offline** (`!navigator.onLine` ou `FetchError` sem `statusCode`). Em falha de rede, restaurar `SessionUser` do `sessionSnapshot` (se existir) e marcar `sessionOfflineFallback = true` para revalidar `/api/auth/me` com `force = true` assim que `isOnline` voltar a `true`.
     - **Logout com pendências:** Antes de executar `logout()` quando `pendingCount + conflictCount > 0`, exibir diálogo de confirmação alertando que há registros ainda não enviados ao servidor (permitindo sincronizar antes, manter para depois ou sair limpando `readCache`/`sessionSnapshot`, preservando ou descartando explicitamente a outbox).
     - **Sessão expirada (`401`) durante sincronização automática:** Pausa a outbox sem descartar dados do motorista e exibe banner/toast orientando novo login; após autenticar com o mesmo `driverId`, a outbox retoma a drenagem automaticamente.
2. **Armadilha do Cache Sujo (`useDashboard.ts`, `useExpenses.ts`):**
   - `consumeDirtyCacheFlag` e `invalidateDashboardCache(true)` hoje executam `clearNuxtData(...)`, o que zera a tela caso o usuário navegue sem rede.
   - **Regra:** Nunca executar `clearNuxtData` destrutivo quando `!isOnline.value`; todas as leituras (`useDashboard`, `useTrips`, `useExpenses`, `useDriverSettings`, `usePrintReport`) devem hidratar o `readCache` do IndexedDB como fallback sempre que `asyncData.data.value` estiver nulo ou a rede falhar, aplicando sobre ele a projeção otimista da `outbox` para a competência selecionada.
3. **Quota e Retenção de Armazenamento:**
   - Monitorar via `navigator.storage?.estimate()` (quando suportado) e exibir uso no `OfflineSyncCard.vue`.
   - Reter no `readCache` no máximo os últimos 12 meses acessados e remover itens da `outbox` com status `sincronizado` após confirmação (ou retenção máxima de `24h`). Em `QuotaExceededError`, purgar `readCache` mais antigo via LRU antes de falhar, **nunca** apagando itens `pendente`/`erro`/`conflito` da `outbox`.

---

## 10. Estratégia de Testes (Offline & Sincronização)

1. **Unitários (`test/unit/` — Node + SQLite `:memory:`):**
   - `sync-outbox.spec.ts`: criação FIFO, backoff exponencial, coalescência (`create+update`, `create+delete`, `update+update`, `update+delete`), projeção otimista (inclusive geração das despesas vinculadas de viagem) e validação Zod de `sync.schema.ts`.
   - `trip.service.spec.ts` & `expense.service.spec.ts`: idempotência por `clientId` (2 chamadas com mesmo `clientId` criam apenas 1 linha no SQLite `:memory:`); `PUT`/`DELETE` com `expectedUpdatedAt` divergente lançam `DomainError('CONFLICT')` com `serverSnapshot`.
2. **Integração / Nuxt (`test/nuxt/` — `happy-dom`):**
   - `offline-auth.spec.ts`: `auth.global.ts` + `useAuthSession` mantêm usuário autenticado em falha de rede com `sessionSnapshot` no IndexedDB mockado/fake-indexeddb e deslogam em `401` real.
   - `network-status.spec.ts`: singleton de listeners (`online`, `visibilitychange`) sem duplicação de timers; transição de estados do `TelemetrySyncBadge.vue`.
3. **E2E (`test/e2e/` — Playwright `context.setOffline(true/false)`):**
   - **Offline → Online:** criar viagem e despesa sem rede, verificar persistência após reload offline, restaurar rede (`setOffline(false)`) e confirmar envio único ao SQLite.
   - **Queda durante sync / Idempotência:** abortar resposta após gravação ou reenviar mesmo `clientId` sem duplicar no banco.
   - **Conflito `409`:** alterar viagem via SQLite/API externamente, editar offline, reconectar, verificar estado `conflito` em `/settings` e testar resolução manual (`Sobrescrever` e `Manter servidor`).

---

## 11. Gates da CONSTITUTION e Pontos em Aberto

- **Gates:** **G1–G5**, **G6** (`knip` — `idb` e `@vite-pwa/nuxt` declarados e usados), **G7–G8** (`deps:check` e `test:arch` — `shared/schemas/sync.schema.ts` sem imports de Vue/Nuxt/Drizzle; handlers `server/api/` validando novos campos via `#shared/schemas/`), **G9** (`>= 90%` cobertura em `shared/schemas/sync.schema.ts`, `services`, `repositories` e código novo), **G10** (`nuxt build` com `@vite-pwa/nuxt`), **G11–G13**.
- **Pontos em Aberto:**
  1. Confirmar política exata de `workbox.navigateFallback` com autenticação SSR do Nuxt 4 e diretivas `nuxt-security` durante o teste de `npm run build`.
  2. Definir se o `logout()` com itens pendentes na `outbox` deve bloquear a saída ou exigir confirmação com opção `"Sair e descartar pendências locais"`.
