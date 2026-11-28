# 09 — Especificação de Responsividade & Offline-First: Configurações (`/settings`)

> **Dona de:** `app/pages/settings.vue`, `app/composables/useDriverSettings.ts`, `DriverProfileForm.vue`, `SecurityCredentialsForm.vue`, `TelemetryTargetsCard.vue`, `AccountingExportCard.vue`, `OfflineSyncCard.vue` _(novo)_ (e eventual extração interna `OfflineConflictPanel.vue` / `app/utils/offline-sync-display.ts` para respeitar o limite de linhas da §4.1).  
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (`L1299–1389` — Tela 10: Configurações)  
> **Base Transversal:** [00-overview.md](./00-overview.md) · [01-fundacao-responsiva.md](./01-fundacao-responsiva.md) · [02-offline-sincronizacao.md](./02-offline-sincronizacao.md)  
> **Status:** Especificação técnica (sem alteração de código-fonte nesta etapa)

---

## 1. Visão Geral (Protótipo × Página Nuxt)

A **Tela 10 (`renderSettings`, `L1299–1389`)** de [estrada-plus-prototype.html](../../estrada-plus-prototype.html) possui mapeamento **1:1** com [app/pages/settings.vue](../../app/pages/settings.vue) (`/settings`), adaptando o painel administrativo de três colunas no desktop para uma pilha única ergonômica no smartphone.

| Zona do Protótipo (`L1299–1389`)                                                                       | Correspondência na Aplicação Nuxt (`/settings`)             | Diretriz Consolidada                                                                                                                                                                                                |
| :----------------------------------------------------------------------------------------------------- | :---------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cabeçalho `Configurações` (`L1306–1309`)                                                               | Cabeçalho de `settings.vue` (`L89–99`)                      | Título `h1` responsivo (`text-2xl sm:text-3xl`); badge estático `v2.4.1` descartado para fora de escopo.                                                                                                            |
| Card resumo do motorista + caminhão (`L1311–1321`)                                                     | `DriverProfileForm.vue` + resumo `lg:hidden`                | No mobile (`< lg`), como `AppSidebar` fica oculta, exibe cartão resumo compacto acima/no topo de `DriverProfileForm` mantendo todos os campos editáveis.                                                            |
| `Acesso e Segurança`: toggle `Desbloqueio Biométrico` (`L1327–1333`) e `Modo Sol Forte` (`L1335–1341`) | `SecurityCredentialsForm.vue` (`L50–133`)                   | **Biometria totalmente removida** (inclusive remoção de `settings-biometric-note` no código atual). `Modo Sol Forte` vai para Sugestões Futuras.                                                                    |
| `Parâmetros Operacionais` (`L1344–1358`)                                                               | `TelemetryTargetsCard.vue` (`L62–142`)                      | Sliders de `Meta Consumo (km/L)` e `Teto de Custo Operacional` com área de toque `min-h-11` e modo somente leitura offline.                                                                                         |
| `Armazenamento Offline` + CSV (`L1360–1373`)                                                           | `OfflineSyncCard.vue` _(novo)_ + `AccountingExportCard.vue` | `OfflineSyncCard` exibe uso estimado de cache, itens da outbox por status, retry/descarte e resolução manual de conflitos `409`; `AccountingExportCard` bloqueia CSV server-side offline mantendo `/reports/print`. |
| Botão `Sair da Conta (Logout)` (`L1380–1382`)                                                          | Botão explícito `lg:hidden` em `settings.vue`               | Necessário porque `logout-btn` da `AppSidebar` fica oculto em `< lg`; valida confirmação se houver pendências/conflitos na outbox.                                                                                  |

### Decisões Obrigatórias desta Spec

1. **Remoção total de biometria:** eliminar o bloco `settings-biometric-note` de `SecurityCredentialsForm.vue` (`L109–118`) e descartar o toggle `Desbloqueio Biométrico` (`L1327–1333`).
2. **Modo somente leitura offline nos 3 formulários:** `DriverProfileForm`, `SecurityCredentialsForm` e `TelemetryTargetsCard` **não** entram na outbox offline. Sem rede, `useDriverSettings` carrega o último snapshot em `readCache` do IndexedDB, passa `:disabled="!isOnline"` aos formulários e exibe alerta claro informando que alterações cadastrais, de credenciais e metas requerem conexão.
3. **Central `OfflineSyncCard.vue` (`#offline-sync`):** substitui a leitura estática `34 registros (4.2 MB)` por telemetria real do IndexedDB (`readCache` + `outbox`), ações de sincronização manual, reenvio/descarte de erros e resolução de conflitos `409`.
4. **Exportação e Logout no Mobile:** `AccountingExportCard` sinaliza e desabilita download de `/api/reports/csv` quando `!isOnline` mantendo acesso a `/reports/print`; `settings.vue` adiciona botão `"Sair da Conta (Desconectar)"` visível em `< lg`.

---

## 2. Estado Atual × Alvo (Tabela de Gaps)

| Artefato                                                                                                                      | Estado Atual                                                                                                                                | Estado Alvo                                                                                                                                                                                                                      | Ação                     |
| :---------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------- |
| [app/pages/settings.vue](../../app/pages/settings.vue) (`168` L)                                                              | Grid `lg:grid-cols-3`, `h1 text-3xl`, sem card offline/sync, sem alerta read-only offline e sem botão logout mobile.                        | `h1 text-2xl sm:text-3xl`, alerta offline read-only, integração de `OfflineSyncCard` (`#offline-sync`), logout mobile (`lg:hidden`) com modal/sheet de confirmação de pendências (`<= 250` L).                                   | **Adaptar**              |
| [app/composables/useDriverSettings.ts](../../app/composables/useDriverSettings.ts) (`99` L)                                   | Usa `useApiFetch('/settings')` e `$fetch` `PUT` direto; `invalidateDashboardCache(true)` limpa NuxtData sem checar rede; sem cache offline. | Integra `useNetworkStatus` + `useOfflineStorage`: persiste `readCache` (`driver:${id}:settings`), faz fallback para cache offline no cliente, bloqueia mutações offline e protege `invalidateDashboardCache` quando `!isOnline`. | **Adaptar**              |
| [DriverProfileForm.vue](../../app/components/settings/DriverProfileForm.vue) (`134` L)                                        | `p-6`, `UInput` padrão (`text-sm`), sem resumo mobile, sem prop `disabled`, botão submit compacto.                                          | `p-4 sm:p-6`, cabeçalho resumo compacto `lg:hidden` (`L1312–1321`), inputs `text-base sm:text-sm min-h-12 sm:min-h-10`, prop `disabled?: boolean`, botão `min-h-11 w-full sm:w-auto`.                                            | **Adaptar**              |
| [SecurityCredentialsForm.vue](../../app/components/settings/SecurityCredentialsForm.vue) (`133` L)                            | `p-6`, exibe `settings-biometric-note` (`L109–118`), sem prop `disabled`, inputs sem classe `text-base sm:text-sm`.                         | **Remove `settings-biometric-note`**, `p-4 sm:p-6`, inputs `text-base sm:text-sm min-h-12 sm:min-h-10`, prop `disabled?: boolean`, botão `min-h-11 w-full sm:w-auto`.                                                            | **Adaptar**              |
| [TelemetryTargetsCard.vue](../../app/components/settings/TelemetryTargetsCard.vue) (`142` L)                                  | `p-6`, `<input type="range">` sem altura touch `>= 44px`, sem prop `disabled`.                                                              | `p-4 sm:p-6`, wrapper touch `min-h-11` nos sliders, estado `disabled` visual e funcional, botão `min-h-11`.                                                                                                                      | **Adaptar**              |
| [AccountingExportCard.vue](../../app/components/settings/AccountingExportCard.vue) (`49` L)                                   | `p-6`, link `<a>` para CSV sempre ativo (quebra sem rede) e `<NuxtLink>` para `/reports/print`.                                             | `p-4 sm:p-6`, prop `isOnline?: boolean` (`true` default), desabilita CSV quando `!isOnline` com aviso explícito, mantém `/reports/print` ativo, botões `min-h-11`.                                                               | **Adaptar**              |
| `app/components/settings/OfflineSyncCard.vue`                                                                                 | Inexistente no código atual (inspirado em `L1360–1373` do protótipo).                                                                       | Exibe uso estimado de cache, contadores e lista da outbox por status (`pendente`, `sincronizando`, `erro`, `conflito`), `"Sincronizar Agora"`, `"Tentar novamente"`/`"Descartar"` e painel de conflito `409`.                    | **Criar**                |
| `app/components/settings/OfflineConflictPanel.vue` & `app/utils/offline-sync-display.ts`                                      | Inexistentes.                                                                                                                               | Subcomponente opcional para comparação local × servidor de conflito `409` e helpers puros de formatação/diff (garante G4 `<= 250` linhas em `.vue` e complexidade `<= 10`).                                                      | **Extrair**              |
| [test/nuxt/settings.spec.ts](../../test/nuxt/settings.spec.ts) & [test/e2e/settings.spec.ts](../../test/e2e/settings.spec.ts) | `L215` (Nuxt) e `L45` (E2E) exigem presença de `settings-biometric-note`; sem cenários mobile/offline/`OfflineSyncCard`.                    | Atualizar asserções removendo `settings-biometric-note` (verificando ausência), e cobrir mobile `390×844`, read-only offline, conflitos `409` e logout mobile.                                                                   | **Atualizar / Expandir** |

---

## 3. Comportamento por Breakpoint (`base`, `sm`, `md`, `lg`, `xl`)

| Breakpoint               | Shell e Navegação                                                                                                                   | Layout de `/settings`                                                                                                                                                                                                 | Formulários, Inputs, Sliders e Ações                                                                                                                                                                                                               |
| :----------------------- | :---------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`base`** (`320–639px`) | `AppMobileTopBar` (`AJUSTES`) + `AppMobileBottomNav` (`Ajustes` ativo, ponto indicador se houver pendências/conflitos) — dona `01`. | 1 coluna (`grid-cols-1 gap-4`); cards com `p-4`; `h1` `text-2xl`; banner offline (se `!isOnline`) no topo; `#offline-sync` com `scroll-mt-24`; botão `"Sair da Conta (Desconectar)"` visível acima da bottom nav.     | `DriverProfileForm` exibe cartão resumo compacto (`lg:hidden`); inputs `text-base` (`16px` anti-zoom iOS) e `min-h-12`; sliders em área `min-h-11`; botões submit, exportação, sync e conflito em `w-full min-h-11` empilhados (`flex-col gap-2`). |
| **`sm`** (`>= 640px`)    | Mesmo shell mobile (`< lg`).                                                                                                        | Cards transitam para `sm:p-6`; `h1` para `sm:text-3xl`; espaçamento `sm:gap-6`.                                                                                                                                       | Inputs retornam à densidade `sm:text-sm sm:min-h-10`; submits de perfil e credenciais alinham à direita (`sm:w-auto`); ações de conflito e erro ficam lado a lado (`sm:flex-row`).                                                                 |
| **`md`** (`>= 768px`)    | Mesmo shell mobile (`< lg`); botão logout mobile continua visível (`lg:hidden`).                                                    | Grid interno de `DriverProfileForm` (`md:grid-cols-2`) e `SecurityCredentialsForm` (`md:grid-cols-2`, e-mail `md:col-span-2`) assume 2 colunas; página segue empilhada em 1 coluna principal.                         | Painel de comparação `409` exibe versões local e servidor lado a lado (`md:grid-cols-2` ou `sm:grid-cols-2`).                                                                                                                                      |
| **`lg`** (`>= 1024px`)   | Shell alterna para `AppSidebar` (`w-64`, com `logout-btn`) + `AppTopBar` (`01-fundacao-responsiva`).                                | Grid principal ativa `lg:grid-cols-3`: coluna esquerda (`lg:col-span-2`) com `DriverProfileForm` + `SecurityCredentialsForm`; coluna direita com `TelemetryTargetsCard` + `AccountingExportCard` + `OfflineSyncCard`. | Resumo duplicado de perfil (`lg:hidden`) e botão `"Sair da Conta (Desconectar)"` (`lg:hidden`) ficam ocultos; layout desktop preservado sem regressão.                                                                                             |
| **`xl`** (`>= 1280px`)   | Mesmo shell desktop.                                                                                                                | Mantém `lg:grid-cols-3` dentro da área `<main class="p-8">`.                                                                                                                                                          | Proporções idênticas ao desktop atual, sem mudança de largura máxima nem densidade.                                                                                                                                                                |

---

## 4. Componentes

Respeitando a regra do dono único e os limites da Constituição §4.1 (`.vue <= 250` linhas, `<= 8` props, zero chamadas `$fetch`/`useFetch`/`useAsyncData`/`useApiFetch` em `app/components/`):

### 4.1 `app/pages/settings.vue` _(Dona: `09`)_

- **Responsabilidade:** Página fina que integra `useDriverSettings()`, `useNetworkStatus()`, `useOfflineStorage()`, `useOfflineOutbox()`, `useCompetencePeriod()` e `useAuthSession()`; gerencia estados de carregamento/erro/vazio, alerta read-only offline, callbacks de `OfflineSyncCard` e diálogo de confirmação de logout mobile/desktop com pendências.
- **Mudanças sem quebrar desktop:** Preserva todos os `data-testid` atuais (`screen-settings`, `settings-loading-state`, `settings-error-state`, `settings-retry-btn`, `settings-empty-state`), a grade `lg:grid-cols-3` e todas as mensagens de toast de sucesso existentes. Mantém tamanho `<= 250` linhas (meta `~215` linhas).

```html
<!-- Trecho ilustrativo de settings.vue -->
<h1 class="mt-1 font-display text-2xl font-bold text-white uppercase sm:text-3xl">
  Perfil do Motorista &amp; Parâmetros do Veículo
</h1>

<UAlert
  v-if="!isOnline"
  color="warning"
  variant="subtle"
  data-testid="settings-offline-readonly-alert"
  icon="i-lucide-wifi-off"
  title="Modo somente leitura (sem conexão)"
  description="Você pode consultar seus dados e sincronizar viagens/despesas pendentes abaixo. Alterações de perfil, senha ou metas exigem internet."
/>
```

### 4.2 `app/composables/useDriverSettings.ts` _(Dona: `09`)_

- **Responsabilidade:** Leitura reativa de `/api/settings` (via `useApiFetch` com chave estável `'driver-settings'`), cache persistente em IndexedDB (`readCache` com `cacheKey = driver:${driverId}:settings`), suporte a fallback offline seguro e execução de mutações `PUT` somente online.
- **Contrato estendido (compatível com consumidores atuais):**

```ts
// Assinatura ilustrativa — app/composables/useDriverSettings.ts
export interface DriverSettingsState {
  settings: ComputedRef<DriverSettingsResponse | null>
  pending: ComputedRef<boolean>
  error: Ref<NuxtError<unknown> | undefined>
  isUsingCachedData: ComputedRef<boolean> // novo
  refresh: () => Promise<void>
  saveProfile: (payload: UpdateDriverProfileInput) => Promise<DriverSettingsResponse>
  saveCredentials: (payload: UpdateCredentialsInput) => Promise<DriverSettingsResponse>
  saveTargets: (payload: UpdateTelemetryTargetsInput) => Promise<DriverSettingsResponse>
}
```

- **Regras de cache e invalidação:**
  1. Ao receber `200 OK` no cliente (ou após `PUT` bem-sucedido), grava o `DriverSettingsResponse` em `readCache` associado ao `driverId` ativo (`useAuthSession().user.value?.id`).
  2. Quando `!isOnline.value` ou `settingsAsyncData.error.value` for erro de rede sem `data.value`, hidrata `cachedSettings` a partir do `readCache` do `driverId` ativo, evitando tela de erro quando há snapshot local.
  3. Em `persistSettings`, verifica `if (import.meta.client && !isOnline.value)` antes de chamar `$fetch`, lançando erro explícito em `pt-BR`.
  4. Substitui `await invalidateDashboardCache(true)` direto por chamada condicionada: se `isOnline.value`, invalida imediatamente; caso contrário, apenas marca sinalizador dirty sem `clearNuxtData` destrutivo (alinhado à spec `02` §9.2).

### 4.3 `app/components/settings/DriverProfileForm.vue` _(Dona: `09`)_

- **Responsabilidade:** Exibir resumo compacto do transportador no mobile (`lg:hidden`, inspirado em `L1312–1321` usando `computeInitials` e `formatDriverSummary` de `#shared/utils/driver-profile`) e formulário editável de identificação e veículo (`name`, `rntrc`, `vehicleModel`, `vehiclePlates`).
- **Props (`4` <= `8`) & Emits:**
  - `profile: DriverProfileFields`
  - `saving?: boolean` (`false`)
  - `errorMessage?: string | null` (`null`)
  - `disabled?: boolean` _(novo, `false`)_
  - `emit('submit', payload: UpdateDriverProfileInput)`
- **Variações responsivas e proteção desktop:**
  - Card raiz troca `p-6` por `p-4 sm:p-6`.
  - Inputs recebem `:disabled="disabled || saving"` e `:ui="{ base: 'text-base sm:text-sm min-h-12 sm:min-h-10' }"` (ou classes equivalentes validadas por `better-tailwindcss`).
  - Botão `settings-save-profile-btn` recebe `:disabled="disabled"` e `class="min-h-11 w-full justify-center font-mono text-xs sm:w-auto"`.
  - Bloco resumo mobile usa `lg:hidden`, preservando 100% do layout `>= lg`.

### 4.4 `app/components/settings/SecurityCredentialsForm.vue` _(Dona: `09`)_

- **Responsabilidade:** Formulário autenticado de alteração de `email`, `currentPassword` e `newPassword`.
- **Props (`5` <= `8`) & Emits:**
  - `email: string`, `updatedAt: string`, `saving?: boolean`, `errorMessage?: string | null`, `disabled?: boolean` _(novo, `false`)_
  - `emit('submit', payload: UpdateCredentialsInput)`
- **Alteração aprovada:** **Remoção completa** da `div[data-testid="settings-biometric-note"]` (`L109–118`).
- **Variações responsivas:** `p-4 sm:p-6`; inputs com `:disabled="disabled || saving"` e fonte `text-base sm:text-sm` (`min-h-12 sm:min-h-10`); botão `settings-save-credentials-btn` com `:disabled="disabled"` e `min-h-11 w-full justify-center sm:w-auto`.

### 4.5 `app/components/settings/TelemetryTargetsCard.vue` _(Dona: `09`)_

- **Responsabilidade:** Ajuste por controles deslizantes (`range`) de `targetConsumptionKmL` (`1.80–3.20 km/L`) e `maxCostPerKmReais` (`R$ 3,50–7,00 / km`).
- **Props (`5` <= `8`) & Emits:**
  - `targetConsumptionKmL: number`, `maxCostPerKmReais: number`, `saving?: boolean`, `errorMessage?: string | null`, `disabled?: boolean` _(novo, `false`)_
  - `emit('submit', payload: UpdateTelemetryTargetsInput)`
- **Variações responsivas e ergonomia touch:**
  - `p-4 sm:p-6`.
  - Cada `<input type="range">` recebe wrapper `flex min-h-11 items-center` (`44px` de área clicável), `:disabled="disabled || saving"`, `aria-valuetext` formatado e classe de slider confortável (`h-2.5 w-full cursor-pointer accent-amber-default disabled:cursor-not-allowed disabled:opacity-50`).
  - Botão `settings-save-targets-btn` recebe `:disabled="disabled"` e `min-h-11`.

### 4.6 `app/components/settings/AccountingExportCard.vue` _(Dona: `09`)_

- **Responsabilidade:** Acesso às duas saídas contábeis mensais (`month`, `monthLabel`): download CSV (`/api/reports/csv`) e impressão A4 (`/reports/print`).
- **Props (`3` <= `8`) & Emits:**
  - `month: string`, `monthLabel: string`, `isOnline?: boolean` _(novo, `true` — garante compatibilidade caso montado isolado)_
  - Sem emits.
- **Comportamento offline e responsivo:**
  - Card usa `p-4 sm:p-6`; ambos os controles têm `min-h-11` (`44px`).
  - Quando `isOnline` é `true`: mantém `<a :href="csvHref" :download="csvFilename" data-testid="export-csv-btn">` idêntico ao atual.
  - Quando `!isOnline`: renderiza `<button type="button" disabled aria-disabled="true" data-testid="export-csv-btn">` com estilo atenuado (`opacity-50 cursor-not-allowed`) e microtexto `"Exportação CSV requer conexão com o servidor."`, evitando disparo para endpoint `NetworkOnly`.
  - `<NuxtLink :to="printRoute" data-testid="export-print-pdf-btn">` permanece ativo offline (suportado por cache local conforme spec `11`).

### 4.7 `app/components/settings/OfflineSyncCard.vue` _(Novo — Dona: `09`)_

- **Responsabilidade:** Central de armazenamento offline e gerenciamento completo da `outbox` em `/settings#offline-sync` (baseada em `L1360–1373` do protótipo + requisitos da spec `02`). Componente estritamente apresentacional (recebe dados via props de `settings.vue` e emite eventos sem chamadas de rede/IDB diretas).
- **Props (`6` <= `8`) & Emits:**

```ts
// Assinatura ilustrativa — app/components/settings/OfflineSyncCard.vue
export interface OfflineStorageSummary {
  cachedTripsCount: number
  cachedExpensesCount: number
  usedBytes: number | null
  quotaBytes: number | null
}

const props = withDefaults(
  defineProps<{
    isOnline: boolean
    isSyncing: boolean
    outboxItems: OutboxItem[]
    storageInfo: OfflineStorageSummary
    lastSyncLabel: string
    resolvingItemId?: string | null
  }>(),
  { resolvingItemId: null },
)

const emit = defineEmits<{
  syncNow: []
  retryItem: [itemId: string]
  discardItem: [itemId: string]
  resolveConflict: [payload: { itemId: string; resolution: 'overwrite_server' | 'keep_server' }]
}>()
```

- **Anatomia e variação responsiva (`p-4 sm:p-6`, `id="offline-sync"`, `scroll-mt-24 lg:scroll-mt-20`):**
  1. **Cabeçalho e Armazenamento Local:** título `"Sincronização & Cache Offline"`, `lastSyncLabel`, total de registros em `readCache` (`Viagens em cache`, `Despesas em cache`) e uso estimado formatado via `navigator.storage.estimate()` (ex.: `"4,2 MB usados"` ou `"Cache local ativo"` quando não suportado pelo navegador).
  2. **Contadores por Status + Botão `"Sincronizar Agora"`:** resumo de badges por status (`pendente`, `sincronizando`, `erro`, `conflito`) e botão `data-testid="sync-now-btn"` (`min-h-11 w-full sm:w-auto`, `:loading="isSyncing"`, `:disabled="!isOnline || isSyncing || actionableCount === 0"`).
  3. **Lista de Itens da Outbox:** renderiza itens não sincronizados (`pendente`, `sincronizando`, `erro`, `conflito`) com:
     - `ItemSyncBadge` (**dona: `02`**) indicando o status canônico;
     - Título legível da entidade/operação (`Nova viagem`, `Edição de despesa`, `Exclusão de viagem`, etc.) e resumo gerado por helper puro `app/utils/offline-sync-display.ts`;
     - Em itens `erro`: alerta com `lastError` e botões `min-h-11` **`"Tentar novamente"`** (`data-testid="outbox-retry-btn"`) e **`"Descartar"`** (`data-testid="outbox-discard-btn"`);
     - Em itens `conflito` (`409`): renderiza `OfflineConflictPanel.vue` comparando snapshot local × servidor com ações **`"Sobrescrever com minha versão"`** (`data-testid="conflict-overwrite-btn"`) e **`"Manter versão do servidor"`** (`data-testid="conflict-keep-server-btn"`).
- **Orçamento de linhas (Gate G4):** Para manter `OfflineSyncCard.vue <= 250` linhas, extrair o painel comparativo de conflito para `OfflineConflictPanel.vue` (`<= 120` L) e a formatação de bytes/snapshots para `app/utils/offline-sync-display.ts` (`<= 140` L).

### 4.8 Componentes Consumidos de Outras Specs (Sem Duplicar Especificação)

- `AppMobileTopBar.vue` & `AppMobileBottomNav.vue` (**Dona: `01`**): em `/settings`, o link de status na barra superior navega para `/settings#offline-sync`; a aba `Ajustes` fica ativa e sinaliza badge de atenção quando `pendingCount + conflictCount > 0`.
- `AppSidebar.vue` (**Dona: `01`**): mantém `logout-btn` apenas em `>= lg`; em `< lg`, fica oculta e o logout é assumido pelo botão `"Sair da Conta (Desconectar)"` no rodapé de `settings.vue`.
- `AppResponsiveOverlay.vue` (**Dona: `01`**): utilizado por `settings.vue` no modal/drawer de confirmação de logout quando existirem pendências/conflitos na outbox.
- `ItemSyncBadge.vue` & `TelemetrySyncBadge.vue` (**Dona: `02`**): consumidos para sinalizar status por item na outbox e estado global da rede.

---

## 5. Estados (Vazio, Loading, Erro, Offline, Pendente, Conflito)

| Estado                        | Condição                          | Comportamento Visual e Comportamento em `/settings`                                                                                                                                                                                                                                         |
| :---------------------------- | :-------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Loading**                   | `pending && !settings`            | Exibe `settings-loading-state` (`p-4 sm:p-6`). Se offline em cold-start, `useDriverSettings` consulta `readCache` antes de renderizar erro.                                                                                                                                                 |
| **Erro sem Cache**            | `error && !settings`              | Exibe `settings-error-state` + `settings-retry-btn` (`min-h-11`). Se `!isOnline`, informa que é necessária conexão inicial para baixar o perfil pela primeira vez.                                                                                                                          |
| **Vazio**                     | `!settings`                       | Preserva `settings-empty-state` (`p-4 sm:p-6`).                                                                                                                                                                                                                                             |
| **Offline (Somente Leitura)** | `!isOnline && settings`           | Exibe `settings-offline-readonly-alert` (`warning`, com link rápido para `#offline-sync` se houver itens na fila); desabilita os 3 formulários (`:disabled="true"`), desabilita botão CSV em `AccountingExportCard`, mantém `/reports/print`, `OfflineSyncCard` e logout mobile funcionais. |
| **Pendente / Sincronizando**  | `pendingCount > 0 \|\| isSyncing` | `OfflineSyncCard` lista itens com `ItemSyncBadge` (`Pendente` / `Sincronizando`); botão `"Sincronizar Agora"` fica ativo se online (ou desabilitado com rótulo `"Aguardando conexão"` se offline).                                                                                          |
| **Erro na Outbox**            | `errorCount > 0`                  | Destaca erro `lastError` em `pt-BR` por item na lista da outbox e disponibiliza botões `"Tentar novamente"` e `"Descartar"`.                                                                                                                                                                |
| **Conflito `409`**            | `conflictCount > 0`               | Destaca card/item em borda `border-highway-red/40`, exibe comparação lado a lado (**Sua versão offline** vs **Versão atual no servidor**) e bloqueia envio automático daquele item até escolha manual (_"Sobrescrever com minha versão"_ ou _"Manter versão do servidor"_).                 |

---

## 6. Formulários e Offline

### 6.1 Política de Formulários de Configurações

- **Nenhuma mutação de `/settings` entra na outbox offline.**
  - `DriverProfileForm.vue` → valida via `updateDriverProfileSchema` (`#shared/schemas/settings.schema`), envia `PUT /api/settings/profile` apenas quando online.
  - `SecurityCredentialsForm.vue` → valida via `updateCredentialsSchema`, envia `PUT /api/settings/credentials` apenas quando online (exige verificação de hash `scrypt` da senha atual e unicidade de e-mail no servidor).
  - `TelemetryTargetsCard.vue` → valida via `updateTelemetryTargetsSchema`, envia `PUT /api/settings/targets` apenas quando online.
- **Schemas Zod preservados:** nenhuma alteração em `shared/schemas/settings.schema.ts`; nenhum `z.object(...)` fora de `shared/schemas/`.
- **Feedback ao usuário offline:** inputs e botões de salvar recebem `disabled` enquanto `!isOnline`, acompanhados do alerta `settings-offline-readonly-alert` explicando o motivo e mantendo visíveis os valores salvos em `readCache`.

### 6.2 Regras da Central `OfflineSyncCard` e Logout com Pendências

- **Sincronizar Agora (`syncNow`):** aciona `triggerSync('manual')` em `useNetworkStatus` / `useOfflineOutbox`; se algum item retornar `409`, o item muda para `conflito` com `conflictSnapshot` e aparece no painel comparativo.
- **Tentar novamente (`retryItem`):** reseta `retryCount = 0`, `nextRetryAt = null`, status → `pendente`, e dispara drenagem se `isOnline`.
- **Descartar (`discardItem`):** remove o registro da `outbox` e limpa eventual entrada otimista local vinculada (`localTempId`), mantendo o cache base intacto.
- **Resolver Conflito (`resolveConflict`):**
  - `'overwrite_server'`: atualiza `expectedUpdatedAt` do item na outbox para `conflictSnapshot.updatedAt`, limpa `conflictSnapshot`, altera status para `pendente` e dispara `drainOutbox()`.
  - `'keep_server'`: remove o item da outbox e sobrescreve o respectivo registro no `readCache` com `conflictSnapshot`, disparando atualização reativa de listas/dashboard.
- **Botão `"Sair da Conta (Desconectar)"` (`lg:hidden`, `data-testid="settings-mobile-logout-btn"`):**
  - Posicionado ao final de `/settings` apenas em `< lg` (`min-h-12 w-full`, estilo inspirado em `L1380`).
  - Se `pendingCount + conflictCount === 0`: executa `logout()` e redireciona para `/login`.
  - Se `pendingCount + conflictCount > 0`: abre diálogo de confirmação (`AppResponsiveOverlay`) avisando quantos registros locais aguardam envio/resolução, permitindo **"Sincronizar antes de sair"** (quando `isOnline`), **"Sair e manter/descartar conforme política"** (ver Ponto em Aberto 1) ou **"Cancelar"**.

---

## 7. Biometria

- **Ocorrências encontradas na Fase 0:**
  1. `estrada-plus-prototype.html` (`L1327–1333`): toggle `Desbloqueio Biométrico` (`"Acesso instantâneo por impressão digital"`) na Tela 10.
  2. `app/components/settings/SecurityCredentialsForm.vue` (`L109–118`): aviso `data-testid="settings-biometric-note"` com o texto _"Nota desktop: Desbloqueio biométrico (FaceID/Impressão digital) é exclusivo da versão mobile e está desativado nesta estação de mesa."_
  3. `test/nuxt/settings.spec.ts` (`L215–217`) e `test/e2e/settings.spec.ts` (`L45–47`): asserções validando o texto de `settings-biometric-note`.
- **Decisão adotada (aprovada pelo usuário e consolidada em `00-overview.md` §7.1):**
  - A aplicação Estrada+ é **exclusivamente web/PWA** neste ciclo, sem suporte a biometria nativa ou WebAuthn/Passkeys.
  - O bloco `settings-biometric-note` será **removido integralmente** de `SecurityCredentialsForm.vue`.
  - O toggle `Desbloqueio Biométrico` (`L1327–1333`) do protótipo é **descartado** do escopo.
  - Os testes `test/nuxt/settings.spec.ts` e `test/e2e/settings.spec.ts` deverão ser atualizados para comprovar a ausência de `settings-biometric-note` (ver Seção 9).

---

## 8. Acessibilidade e Desempenho

- **Hierarquia e Semântica (`vuejs-accessibility`):** único `<h1>` no topo da página; cada card usa `<section>` com `<h2>`; sliders de `TelemetryTargetsCard.vue` preservam `<label :for="id">` gerado com `useId()`, recebendo `aria-valuetext` legível (`"2,35 km/L"`, `"R$ 5,10 / km"`).
- **Alvos de toque (`>= 44×44 px`):** todos os botões (`settings-save-profile-btn`, `settings-save-credentials-btn`, `settings-save-targets-btn`, `export-csv-btn`, `export-print-pdf-btn`, `sync-now-btn`, `outbox-retry-btn`, `outbox-discard-btn`, `conflict-overwrite-btn`, `conflict-keep-server-btn`, `settings-mobile-logout-btn`) e wrappers dos sliders têm `min-h-11` (`44px`) ou `min-h-12` (`48px` nos inputs/logout mobile).
- **Anti-zoom iOS Safari:** todos os `UInput` de `DriverProfileForm` e `SecurityCredentialsForm` usam `text-base sm:text-sm` (`>= 16px` em `< 640px`).
- **Estados sem depender só de cor:** modo somente leitura offline, itens de erro/conflito e download CSV desabilitado usam ícones (`i-lucide-wifi-off`, `i-lucide-alert-triangle`, `i-lucide-lock`) combinados com texto descritivo e `aria-disabled="true"` / `disabled`.
- **Desempenho e Hidratação:** `navigator.storage?.estimate()` roda apenas após `onMounted` no cliente para não gerar _hydration mismatch_; lista de itens em `OfflineSyncCard` exibe apenas registros pendentes/erro/conflito ativos (itens `sincronizado` são expurgados segundo retenção da spec `02`).

---

## 9. Estratégia de Testes

### 9.1 Atualização Obrigatória dos Testes Existentes (Remoção de Biometria)

- **`test/nuxt/settings.spec.ts` (`L201`, `L215–217`):** atualizar o nome do caso para refletir ausência de biometria e substituir a asserção de `settings-biometric-note` por:
  ```ts
  expect(wrapper.find('[data-testid="settings-biometric-note"]').exists()).toBe(false)
  ```
- **`test/e2e/settings.spec.ts` (`L45–47`):** substituir `await expect(page.getByTestId('settings-biometric-note')).toContainText(...)` por:
  ```ts
  await expect(page.getByTestId('settings-biometric-note')).toHaveCount(0)
  ```

### 9.2 Testes Unitários e de Componente / Nuxt (`test/unit/` e `test/nuxt/`)

1. **`test/unit/offline-sync-display.spec.ts` _(novo)_:** formatação de uso de armazenamento (`null`, `KB`, `MB`), resumo de itens de outbox e geração de comparativo de conflitos `409` para `TripDto` e `ExpenseDto`.
2. **`test/nuxt/settings.spec.ts` (expansão):**
   - Com `!isOnline`, `useDriverSettings` retorna snapshot do `readCache` e impede mutações sem chamar `$fetch`.
   - `DriverProfileForm`, `SecurityCredentialsForm` e `TelemetryTargetsCard` com `:disabled="true"` desabilitam campos e submit.
   - `AccountingExportCard` com `:is-online="false"` desabilita `export-csv-btn` mantendo `export-print-pdf-btn` navegável.
   - Logout mobile em `settings.vue` aciona confirmação quando `pendingCount + conflictCount > 0`.
3. **`test/nuxt/offline-sync-card.spec.ts` _(novo)_:**
   - Estado vazio sem pendências;
   - Contadores e renderização de itens `pendente`, `sincronizando`, `erro` e `conflito`;
   - Emissão de `syncNow`, `retryItem`, `discardItem` e `resolveConflict` (`overwrite_server` e `keep_server`).

### 9.3 Testes E2E (`test/e2e/settings.spec.ts`)

- **Desktop (`1280×800`):** preserva todos os cenários existentes (atualização de perfil → `AppSidebar`, credenciais → reautenticação, metas → Dashboard `/`), confirmando ausência de `settings-biometric-note`, exibição do `OfflineSyncCard` e ocultação do botão `settings-mobile-logout-btn`.
- **Mobile (`390×844`):**
  1. Navegação via `AppMobileBottomNav` (`Ajustes`), validação de `scrollWidth <= clientWidth` (também checado em `320×568`), alvos de toque `>= 44px` e `font-size >= 16px` nos inputs.
  2. **Modo Somente Leitura Offline:** acessar `/settings` online (populando cache), ativar `context.setOffline(true)`, recarregar página e confirmar dados exibidos do cache, alerta `settings-offline-readonly-alert`, inputs/submits desabilitados, CSV bloqueado e link `/reports/print` ativo.
  3. **Resolução de Conflito `409`:** alterar viagem offline enquanto a mesma viagem foi atualizada no banco, reconectar (`setOffline(false)`), acessar `/settings#offline-sync`, validar painel comparativo e testar ambos os botões (_"Sobrescrever com minha versão"_ e _"Manter versão do servidor"_).
  4. **Logout Mobile:** validar `"Sair da Conta (Desconectar)"` sem pendências (redireciona para `/login`) e com item pendente na outbox (exibe confirmação antes de sair).

---

## 10. Gates da CONSTITUTION Aplicáveis

| Gate                                          | Exigência Aplicada a `09-configuracoes`                                                                                                                                                     |
| :-------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **G1** `format:check`                         | Formatação Prettier e ordenação de classes Tailwind v4 em `settings.vue` e nos 5+ componentes de `settings/`.                                                                               |
| **G2** `lint`                                 | 0 erros e 0 warnings (`better-tailwindcss`, `vuejs-accessibility` em labels dos sliders/botões disabled, `consistent-type-imports`).                                                        |
| **G3** `typecheck`                            | `vue-tsc` `strict: true` com `exactOptionalPropertyTypes` nas props opcionais e union discriminada `TripDto \| ExpenseDto` no painel `409`.                                                 |
| **G4** Complexidade/Tamanho                   | **Crítico:** manter `settings.vue <= 250` L e `OfflineSyncCard.vue <= 250` L (extraindo `OfflineConflictPanel.vue` e `offline-sync-display.ts`), funções `<= 50` L e complexidade `<= 10`.  |
| **G5** `dup:check`                            | `jscpd <= 3%` — reutilizar `formatCurrencyFromCents`, `formatKm`, `formatDateBr` (`app/utils/formatters.ts`) e `computeInitials`, `formatDriverSummary` (`shared/utils/driver-profile.ts`). |
| **G6** `unused:check`                         | `knip` sem exports ou helpers não utilizados.                                                                                                                                               |
| **G7 / G8** `deps:check` & `test:arch`        | Nenhum componente em `app/components/settings/` chama `$fetch`/`useFetch`/`useAsyncData`/`useApiFetch`; nenhum `z.object(` fora de `shared/schemas/`.                                       |
| **G9** `test:coverage`                        | `>= 90%` linhas e branches em código novo/alterado (`OfflineSyncCard`, `OfflineConflictPanel`, `offline-sync-display.ts`, `useDriverSettings`).                                             |
| **G10** `build`                               | `nuxt build` limpo com PWA e SSR.                                                                                                                                                           |
| **G11 / G12** `audit:check` & `secrets:check` | Zero segredos/tokens reais em mocks ou testes de credenciais.                                                                                                                               |
| **G13** `test:e2e`                            | `test/e2e/settings.spec.ts` 100% verde em `1280×800` e `390×844`.                                                                                                                           |
| **G14** `test:load:smoke`                     | Não aplicável (nenhum endpoint novo criado por esta spec; mutações offline de sync são cobertas pela spec `02`).                                                                            |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### Checklist de Aceite

- [ ] `settings-biometric-note` removido de `SecurityCredentialsForm.vue`, sem toggle biométrico na UI e com `test/nuxt/settings.spec.ts:215` e `test/e2e/settings.spec.ts:45` atualizados para validar sua remoção.
- [ ] Em `!isOnline`, `/settings` carrega o último snapshot de `readCache` do motorista, exibe alerta de modo somente leitura, desabilita todos os campos e botões dos 3 formulários e impede mutações em `useDriverSettings`.
- [ ] `AccountingExportCard.vue` desabilita/sinaliza o download CSV server-side quando `!isOnline` e mantém acesso ativo a `/reports/print`.
- [ ] `OfflineSyncCard.vue` (`#offline-sync`) exibe uso estimado de cache, itens da outbox pelos status canônicos, `"Sincronizar Agora"`, `"Tentar novamente"`/`"Descartar"` para erros e comparação local × servidor para conflitos `409` (_"Sobrescrever com minha versão"_ vs _"Manter versão do servidor"_).
- [ ] Botão `"Sair da Conta (Desconectar)"` visível apenas em `< lg` (`lg:hidden`), exigindo confirmação caso existam itens pendentes ou em conflito na outbox.
- [ ] Todos os alvos de toque atingem `>= 44×44 px` (`min-h-11`), inputs usam `text-base sm:text-sm` sem auto-zoom iOS, sliders têm área confortável e não há overflow horizontal desde `320px`.
- [ ] Zero regressão funcional/visual no desktop `>= lg` (todos os `data-testid` e fluxos desktop preservados, exceto `settings-biometric-note`).
- [ ] `settings.vue` e todos os componentes de `app/components/settings/` respeitam `<= 250` linhas (Gate G4) e passam `npm run quality`.

### Dependências de Outras Specs

- **[01-fundacao-responsiva.md](./01-fundacao-responsiva.md):** `default.vue`, `AppMobileTopBar` (atalho `#offline-sync`), `AppMobileBottomNav`, `AppResponsiveOverlay` e utilitários `pb-safe`.
- **[02-offline-sincronizacao.md](./02-offline-sincronizacao.md):** `useNetworkStatus`, `useOfflineStorage`, `useOfflineOutbox`, `ItemSyncBadge`, `shared/schemas/sync.schema.ts` e retorno `409 Conflict` (`serverSnapshot`).
- **[07-viagens.md](./07-viagens.md) & [08-despesas.md](./08-despesas.md):** emissores das operações enfileiradas na outbox gerenciada em `OfflineSyncCard.vue`.
- **[11-relatorio-impressao.md](./11-relatorio-impressao.md):** leitura offline de `/reports/print` para manter `export-print-pdf-btn` funcional sem conexão.

### Pontos em Aberto

1. **Logout offline com pendências na outbox:** alinhar com o ponto em aberto 2 da spec `02` se a confirmação de logout permitirá `"Sair e descartar pendências"` (ou manter fila isolada por `driverId` até novo login com o mesmo motorista).
2. **Ordem de exibição em `< lg`:** confirmar se `OfflineSyncCard` permanece na ordem natural abaixo dos formulários (acessível via âncora `#offline-sync` e link no banner offline) ou se sobe via classe condicional quando `conflictCount + errorCount > 0`.
3. **Fallback quando `navigator.storage?.estimate` não está disponível:** confirmar exibição apenas da contagem de registros em cache sem estimativa em MB nesse cenário.

---

## Sugestões Futuras (Fora de Escopo)

Funcionalidades presentes na Tela 10 de [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (`L1299–1389`) que ficam deliberadamente **fora** desta entrega:

1. **Toggle `"Modo Sol Forte Automático"` (`L1335–1341`):** alternância automática/manual de contraste diurno extremo (`.sunlight-mode`), já listada em [00-overview.md](./00-overview.md) §9.4.
2. **Campo `"Preço Diesel Referência"` (`L1350–1352`):** referência fixa (`R$ 6,05 / L`) no protótipo, inexistente em `shared/schemas/settings.schema.ts` e no schema SQLite atual.
3. **Etiqueta estática de versão/build (`L1308`, `v2.4.1 (Build 890)`):** elemento ilustrativo do protótipo sem endpoint ou metadado de build correspondente.
