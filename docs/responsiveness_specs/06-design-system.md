# 06 — Especificação de Tela: Sistema de Design (`design-system`)

> **Rota:** `/design-system` (`app/pages/design-system.vue` — restrita a `import.meta.dev === true`)
> **Dona de:** `app/pages/design-system.vue`, `ColorPaletteSection.vue`, `TypographySection.vue`, `FormInputsSection.vue`, `ButtonMatrixSection.vue`
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (Tela 1 `renderDesignSystem`, `L410–540`)
> **Specs Transversais Associadas:** [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md) (`default.vue`, `AppUnitInput`, `AppRoadDivider`, tokens CSS) · [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) (`TelemetrySyncBadge`, `ItemSyncBadge`, 5 status canônicos da Outbox)

---

## 1. Visão Geral

A rota `/design-system` implementa o **catálogo vivo Night Highway** do **Estrada+** em correspondência **1:1** com a Tela 1 (`renderDesignSystem`, `L410–540`) de `estrada-plus-prototype.html` e com a especificação original em [raw_specs/02-design-system-e-layout.md](../raw_specs/02-design-system-e-layout.md). A página reúne em 4 seções os tokens OKLCH/Hex, a hierarquia tipográfica (`Oswald`, `Inter`, `JetBrains Mono`), os estados de entrada de formulário e a matriz de botões e indicadores de sincronização.

### Regra Normativa de Visibilidade (`dev` vs `production`)

Conforme a regra **RN-DS-06** e os testes automatizados em [test/e2e/navigation.spec.ts](../../test/e2e/navigation.spec.ts) (`L61–71`) e [test/nuxt/layout.spec.ts](../../test/nuxt/layout.spec.ts) (`L137–171`):

- **Em desenvolvimento (`import.meta.dev === true`):** A rota `/design-system` é acessível dentro do shell `default.vue` (exigindo sessão autenticada pelo middleware `app/middleware/auth.global.ts`), exibindo o item `Sistema de Design [SPEC]` (`data-testid="nav-design-system"`) em `AppSidebar.vue` (`>= lg`) e atalho discreto `SPEC` em `AppMobileTopBar.vue` (`< lg`, dona `01`), preservando as 4 abas operacionais da `AppMobileBottomNav`.
- **Em produção (`!import.meta.dev`):** O middleware inline em `definePageMeta` de `app/pages/design-system.vue` redireciona imediatamente para `/` (`navigateTo('/', { replace: true })`), e os links de navegação para `/design-system` são omitidos tanto no desktop quanto no mobile.

---

## 2. Estado Atual × Alvo

| Artefato / Aspecto                                         | Estado Atual (Código Lido)                                                                                                                                               | Alvo Responsivo & Offline-First                                                                                                                                                                                                                                                                                                  |          Ação           |
| :--------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------: |
| `app/pages/design-system.vue` (`41L`)                      | Guarda `import.meta.dev` redirecionando para `/`; `div[data-testid="screen-design-system"]` com `space-y-8`, `h1` fixo `text-3xl` e `pb-4`.                              | Preservar guarda `import.meta.dev` e `data-testid`; ajustar `space-y-6 sm:space-y-8`, `pb-3 sm:pb-4` e `h1` para `text-2xl sm:text-3xl`.                                                                                                                                                                                         | **Já existe / Adaptar** |
| `ColorPaletteSection.vue` (`116L`)                         | `grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7` com `p-3` e `h-16`. Aperta em `320px` e esmaga cartões em `lg` (`1024px`) quando a `AppSidebar` (`w-64`) está visível. | `grid-cols-1 min-[380px]:grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-7`, `p-2.5 sm:p-3`, `h-14 sm:h-16`, `min-w-0 break-words` nos textos OKLCH/CSS var e `h2` `text-lg sm:text-xl`.                                                                                                                                  |       **Adaptar**       |
| `TypographySection.vue` (`57L`)                            | Cabeçalhos de metadados em `flex items-center justify-between` (comprimem em `< sm`); `p-6`, `text-4xl` e `text-3xl` fixos nos exemplos.                                 | Cabeçalhos em `flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between`; card `p-4 sm:p-6`; escala responsiva (`text-2xl sm:text-3xl md:text-4xl` e `text-xl sm:text-2xl md:text-3xl` no mono) com `gap-3 sm:gap-6`.                                                                                                |       **Adaptar**       |
| `FormInputsSection.vue` (`88L`)                            | Grid `grid-cols-1 gap-6 md:grid-cols-3` e `p-6`; `<select>` e `<input type="date">` nativos com `py-2 text-sm` (`< 44px` e `< 16px`, causando zoom no iOS).              | Grid `grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3`, `p-4 sm:p-6`; controles nativos com `min-h-12 sm:min-h-10 min-w-0 text-base sm:text-sm`; `inputmode` nos exemplares de `AppUnitInput`.                                                                                                                          |       **Adaptar**       |
| `ButtonMatrixSection.vue` (`52L`)                          | Container `flex-wrap`, botões com largura automática e `py-2.5` (`~40px`), `shadow-[0_0_15px_...]` inline; sem demonstração de status offline/sync (`L526–536`).         | Grid/stack `grid grid-cols-1 gap-4 sm:flex sm:flex-wrap sm:items-center sm:gap-6`; botões `w-full sm:w-auto min-h-12 sm:min-h-10`, `focus-visible`, token `shadow-amber-glow` (`01`) + subseção demonstrando `TelemetrySyncBadge` e os **5 status canônicos** (`pendente`, `sincronizando`, `sincronizado`, `erro`, `conflito`). |       **Adaptar**       |
| `AppUnitInput.vue` (`152L`) & `AppRoadDivider.vue` (`14L`) | `AppUnitInput` usa `text-sm` sem `min-h-12`; `AppRoadDivider` pronto.                                                                                                    | Consumir evolução da spec `01` (`min-h-12 sm:min-h-10`, `text-base sm:text-sm`, `shrink-0` nas unidades).                                                                                                                                                                                                                        |  **Referência (`01`)**  |
| `TelemetrySyncBadge.vue` (`52L`) & `ItemSyncBadge.vue`     | `TelemetrySyncBadge` aceita apenas 3 props básicas; `ItemSyncBadge` ainda não existe.                                                                                    | Consumir em modo puramente demonstrativo (props estáticas/locais, sem I/O) dentro de `ButtonMatrixSection.vue`, evitando duplicar `data-testid="sync-status-indicator"`.                                                                                                                                                         |  **Referência (`02`)**  |

---

## 3. Comportamento por Breakpoint

| Faixa      | Largura       | Layout e Densidade da Tela `/design-system`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| :--------- | :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`base`** | `320px–639px` | Shell mobile (`AppMobileTopBar` + `AppMobileBottomNav`, `<main>` com `p-4 pb-24`). Título `h1` `text-2xl`. **Paleta:** `1` coluna de `320–379px` e `2` colunas a partir de `380px` (`390×844` do protótipo). **Tipografia:** metadados empilhados verticalmente (`flex-col`), amostras legíveis sem overflow. **Formulários:** `1` coluna, inputs/select/date com `min-h-12` (`48px`) e `text-base` (`16px`). **Botões:** largura total (`w-full min-h-12`), seguidos pelos badges de status offline em `flex-wrap`. |
| **`sm`**   | `>= 640px`    | Título `h1` retorna a `text-3xl`, containers passam a `p-6` e `gap-6`. **Tipografia:** cabeçalhos de metadados alinham em linha (`sm:flex-row sm:justify-between`). **Formulários:** `2` colunas (`sm:grid-cols-2`), controles nativos retornam para `sm:min-h-10 sm:text-sm`. **Botões:** retornam a largura natural em linha (`sm:w-auto`, `sm:flex-wrap`).                                                                                                                                                        |
| **`md`**   | `>= 768px`    | **Paleta:** `4` colunas (`md:grid-cols-4`). **Tipografia:** amostras atingem escala plena (`md:text-4xl` display, `md:text-3xl` mono). **Formulários:** mantém `2` colunas para acomodar labels extensas sem aperto em tablets retrato (`768px`).                                                                                                                                                                                                                                                                    |
| **`lg`**   | `>= 1024px`   | Shell alterna para `AppSidebar` (`w-64`) + `AppTopBar` + `<main class="p-8 space-y-8">`. **Paleta:** permanece em **`4` colunas** (`md:grid-cols-4`, sem `lg:grid-cols-7`) para evitar cartões comprimidos ao lado da sidebar em `1024px`. **Formulários:** expande para `3` colunas (`lg:grid-cols-3`), preservando o layout desktop atual.                                                                                                                                                                         |
| **`xl`**   | `>= 1280px`   | **Paleta:** expande para **`7` colunas** (`xl:grid-cols-7`), exibindo os 7 tokens Night Highway lado a lado exatamente como no desktop amplo atual.                                                                                                                                                                                                                                                                                                                                                                  |

---

## 4. Componentes

### 4.1 Componentes cujo Dono é esta Spec (`06-design-system`)

#### 1. `app/pages/design-system.vue` (Dona: `06`)

- **Responsabilidade:** Página de catálogo vivo Night Highway restrita a ambiente `dev`, compondo as 4 seções em ordem fixa.
- **Props / Emits:** Nenhum (página raiz Nuxt). Define `definePageMeta` com guarda `!import.meta.dev -> navigateTo('/', { replace: true })` e `useHead`.
- **Variações Responsivas:**
  - Container `<div data-testid="screen-design-system" class="space-y-6 sm:space-y-8">`.
  - Cabeçalho `<div class="border-b border-asphalt-border pb-3 sm:pb-4">` com `<h1 class="mt-1 font-display text-2xl font-bold text-white uppercase sm:text-3xl">`.
- **Preservação Desktop:** Em `>= sm`, `space-y-8`, `pb-4` e `text-3xl` restauram 100% o espaçamento e tipografia atuais. Mantém `data-testid="screen-design-system"` e o redirecionamento em produção intactos.

#### 2. `app/components/design-system/ColorPaletteSection.vue` (Dona: `06`)

- **Responsabilidade:** Renderizar os 7 tokens da paleta Night Highway (`PALETTE_TOKENS`: `--bg`, `--surface`, `--border`, `--fg`, `--muted`, `--accent (Amber)`, `--expense-blue`) com amostra visual, HEX, OKLCH e nome semântico.
- **Props / Emits:** Nenhum (`PALETTE_TOKENS` constante tipada em `<script setup lang="ts">`).
- **Variações Responsivas:**
  - Título `h2`: `text-lg sm:text-xl` (preservando o texto `'1. Paleta de Cores (OKLCH Tokens)'`).
  - Grid: `grid grid-cols-1 gap-3 font-mono text-xs min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-4 xl:grid-cols-7`.
  - Cartão: `min-w-0 space-y-2 rounded-sm bg-asphalt-surface p-2.5 sm:p-3`; amostra `h-14 sm:h-16`; textos de token/OKLCH com `break-words` para não gerar overflow em `320px`.
- **Preservação Desktop:** Em `1280px+` (`xl`), mantém as 7 colunas lado a lado; em `1024px` (`lg`), evita aperto mantendo 4 colunas ao lado da `AppSidebar`.

#### 3. `app/components/design-system/TypographySection.vue` (Dona: `06`)

- **Responsabilidade:** Demonstrar as 3 famílias tipográficas obrigatórias (`Oswald` Display, `Inter` Body, `JetBrains Mono` Instrument).
- **Props / Emits:** Nenhum.
- **Variações Responsivas:**
  - Título `h2`: `text-lg sm:text-xl` (preservando `'2. Hierarquia Tipográfica'`).
  - Card container: `space-y-5 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 sm:space-y-6 sm:p-6`.
  - Cabeçalhos de metadados das 3 pilhas: `flex flex-col gap-0.5 border-b border-asphalt-border pb-1 font-mono text-xs text-highway-muted sm:flex-row sm:items-center sm:justify-between`.
  - Exemplos responsivos sem overflow em `320px`:
    - Display: `text-2xl sm:text-3xl md:text-4xl`, `text-xl sm:text-2xl`, `text-base sm:text-lg`.
    - Monospace container: `flex flex-wrap items-baseline gap-3 font-mono sm:gap-6` com valores em `text-xl sm:text-2xl md:text-3xl` e NF-e em `text-base sm:text-xl`.
- **Preservação Desktop:** Em `>= md`, todas as escalas (`text-4xl`, `text-2xl`, `text-lg`, `text-3xl`, `gap-6`) e alinhamento `justify-between` dos cabeçalhos permanecem idênticos ao estado atual.

#### 4. `app/components/design-system/FormInputsSection.vue` (Dona: `06`)

- **Responsabilidade:** Demonstrar os estados de entrada (`Normal`, `Focado`, `Erro`, `Desabilitado`, `Select` nativo e `Date` nativo) com estado local em memória (`ref` + `useId`).
- **Props / Emits:** Nenhum (sem `z.object(`, sem chamadas HTTP).
- **Variações Responsivas:**
  - Título `h2`: `text-lg sm:text-xl` (preservando `'3. Componentes de Formulário & Estados de Entrada'`).
  - Grid: `grid grid-cols-1 gap-4 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 sm:grid-cols-2 sm:gap-6 sm:p-6 lg:grid-cols-3`.
  - Controles nativos `<select>` e `<input type="date">`: `min-h-12 w-full min-w-0 rounded-sm border border-asphalt-border bg-asphalt-bg px-3 py-2 text-base text-white outline-none focus:border-amber-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default sm:min-h-10 sm:text-sm` (mantendo `font-mono` no `<input type="date">`).
  - Exemplares `AppUnitInput`: recebem `inputmode="numeric"` (`ds-odometer-normal`, `ds-odometer-error`) e `inputmode="decimal"` (`ds-fuel-focused`, `ds-average-disabled`) via `$attrs`.
- **Preservação Desktop:** Em `>= lg`, mantém exatamente 3 colunas, `gap-6`, `p-6`, `sm:text-sm` e todos os labels/valores/erros verificados pelos testes existentes.

#### 5. `app/components/design-system/ButtonMatrixSection.vue` (Dona: `06`)

- **Responsabilidade:** Apresentar a matriz de botões Night Highway (Primário Amber, Secundário Expense Blue, Neutro/Cancelar, Ação Destrutiva) e a subseção de **Status de Conexão & Sincronização Offline** (referência à Tela 1 `L526–536` e aos 5 status canônicos da spec `02`).
- **Props / Emits:** Nenhum. Dados das matrizes podem ser declarados em constantes locais tipadas (`BUTTON_SPECS` / `SYNC_STATUS_DEMOS`) com `v-for` para respeitar DRY (G5) e manter o SFC bem abaixo de 250 linhas (G4).
- **Variações Responsivas:**
  - Título `h2`: `text-lg sm:text-xl` (preservando `'4. Sistema de Botões & Interação'`).
  - Card container: `space-y-6 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 sm:p-6`.
  - Grade de botões: `grid grid-cols-1 gap-4 sm:flex sm:flex-wrap sm:items-center sm:gap-6`.
  - Cada `<button type="button">`: `w-full min-h-12 sm:w-auto sm:min-h-0` (preservando `py-2.5` no desktop) + `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default` e uso do token `shadow-amber-glow` (`01`) no botão primário.
  - Subseção de Status Offline (abaixo de `<AppRoadDivider subtle />`):
    - Grupo A (**Badge de Conexão — Ref. `TelemetrySyncBadge`, spec `02`**): 2 previews lado a lado (`grid grid-cols-1 gap-3 sm:grid-cols-2`) mostrando estado conectado (`SYNC OK`, `ONLINE`) e estado sem rede/com pendências (`N PENDENTE(S)`, `OFFLINE`).
    - Grupo B (**5 Status Canônicos da Outbox — Ref. `ItemSyncBadge`, spec `02`**): lista em `flex flex-wrap items-center gap-2.5` exibindo explicitamente os **5 estados canônicos**: `pendente`, `sincronizando`, `sincronizado`, `erro` e `conflito`, acompanhados de legenda curta em `font-mono text-xs sm:text-[10px] text-highway-muted`.

```vue
<!-- Trecho ilustrativo de layout de botões e status em ButtonMatrixSection.vue -->
<div class="grid grid-cols-1 gap-4 sm:flex sm:flex-wrap sm:items-center sm:gap-6">
  <div class="w-full sm:w-auto">
    <button
      type="button"
      class="min-h-12 w-full rounded-sm bg-amber-default px-5 py-2.5 font-display text-sm font-semibold tracking-wider text-asphalt-bg uppercase shadow-amber-glow transition-all hover:bg-amber-hover active:bg-amber-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default sm:min-h-0 sm:w-auto"
    >
      Botão Primário (Amber)
    </button>
    <p class="mt-1.5 font-mono text-[10px] text-highway-muted">Uso restrito a 1 por viewport</p>
  </div>
</div>
```

### 4.2 Componentes Referenciados de Outras Specs (Apenas Consumo Local)

| Componente               |         Spec Dona          | Uso em `/design-system` e Cuidados de Integração                                                                                                                                                                                                                                                                                   |
| :----------------------- | :------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppUnitInput.vue`       |  `01-fundacao-responsiva`  | Consumido em `FormInputsSection.vue` nos 4 estados (`normal`, `active`, `error`, `disabled`). Herda `min-h-12 sm:min-h-10` e `text-base sm:text-sm` sem alteração de props.                                                                                                                                                        |
| `AppRoadDivider.vue`     |  `01-fundacao-responsiva`  | Consumido opcionalmente com `:subtle="true"` em `ButtonMatrixSection.vue` para separar a matriz de botões da subseção de status offline.                                                                                                                                                                                           |
| `TelemetrySyncBadge.vue` | `02-offline-sincronizacao` | Consumido apenas com props simuladas na subseção de status de `ButtonMatrixSection.vue`. **Atenção:** evitar renderizar `data-testid="sync-status-indicator"` duplicado no DOM (já usado pela `AppSidebar`) — coordenar com `02` um `testId` opcional ou wrapper `ds-sync-preview-*` para não quebrar `strict mode` do Playwright. |
| `ItemSyncBadge.vue`      | `02-offline-sincronizacao` | Consumido para exibir os estados `pendente`, `sincronizando`, `erro` e `conflito`. Como `02` oculta o estado `sincronizado` nas listas operacionais, o catálogo exibe `sincronizado` via prop demonstrativa opcional (ex.: `showSynced`) ou pill semântica equivalente alinhada ao token `highway-green`.                          |

---

## 5. Estados

| Estado                        | Comportamento em `/design-system`                                                                                                                                                                                                                                                  |
| :---------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vazio**                     | Não há dados dinâmicos de API para estado vazio; as 4 seções renderizam constantes e estados de exemplo locais. Em produção (`!import.meta.dev`), o acesso redireciona imediatamente para `/`.                                                                                     |
| **Loading**                   | Sem loading próprio de dados (zero chamadas HTTP na página). Apenas a verificação de sessão em `auth.global.ts` ocorre na entrada da rota.                                                                                                                                         |
| **Erro**                      | O catálogo demonstra o estado de erro visual em `AppUnitInput` (`ds-odometer-error` com `aria-invalid="true"` e `role="alert"` `'Erro: KM final não pode retroceder'`) e o status `erro` na matriz de sync offline. Erros de chunk offline caem em `app/error.vue` (`01`).         |
| **Offline**                   | Como não depende de APIs de domínio, a página permanece navegável e interativa (inputs, select, date, botões) quando em cache PWA/SW em `dev`. O badge do shell indica `OFFLINE` real, enquanto os exemplos em `ButtonMatrixSection.vue` permanecem legíveis para consulta visual. |
| **Pendente de sincronização** | Demonstrado visualmente na subseção de status offline de `ButtonMatrixSection.vue` pelos estados `pendente` e `sincronizando` (além de `pendingCount` no preview de `TelemetrySyncBadge`). A tela nunca grava itens na outbox.                                                     |
| **Conflito**                  | Demonstrado visualmente na subseção de status offline de `ButtonMatrixSection.vue` pelo estado `conflito` (`HTTP 409`, destaque em `highway-red`), servindo de referência visual para o tratamento detalhado em `/settings` (`09-configuracoes.md`).                               |

---

## 6. Formulários e Offline

- **Campos exibidos em `FormInputsSection.vue`:**
  - `ds-odometer-normal`: `AppUnitInput`, `suffix="km"`, `inputmode="numeric"`, valor inicial `'784.320'`.
  - `ds-fuel-focused`: `AppUnitInput`, `prefix="R$"`, `active`, `inputmode="decimal"`, valor inicial `'3.465,00'`.
  - `ds-odometer-error`: `AppUnitInput`, `suffix="km"`, `inputmode="numeric"`, `error="Erro: KM final não pode retroceder"`, valor inicial `'783.100'`.
  - `cargoSelectId`: `<select>` nativo (`Tipo de Carga (Select)`), `v-model="cargoType"`, 4 opções estáticas.
  - `ds-average-disabled`: `AppUnitInput`, `suffix="km/L"`, `disabled`, valor inicial `'2,41'`.
  - `operationDateId`: `<input type="date">` nativo (`Data da Operação (Date)`), `v-model="operationDate"`.
- **Schemas Zod:** Nenhum schema Zod é utilizado ou validado dinamicamente nesta página porque não há submissão de domínio. É **estritamente proibido** declarar `z.object(` em `design-system.vue` ou em `app/components/design-system/*` (regra `NO_ZOD_OBJECT_OUTSIDE_SCHEMAS_RULE` do ESLint e §2.3 da Constituição).
- **Persistência e Sincronização Offline:** Os campos operam 100% em memória local (`ref`), sem gravação no IndexedDB (`outbox` / `readCache`), sem toast de persistência e sem chamadas `$fetch` / `useApiFetch` (proibição arquitetural em `app/components/`). O usuário pode testar entrada tátil, teclado numérico/decimal e estados visuais mesmo offline sem gerar pendências falsas na outbox real do motorista.

---

## 7. Biometria

- **Ocorrências identificadas:** Nem a Tela 1 do protótipo (`estrada-plus-prototype.html` `L410–540`) nem a implementação atual (`app/pages/design-system.vue` e `app/components/design-system/*`) possuem qualquer elemento, token ou ícone de biometria.
- **Decisão adotada:** Alinhado à decisão transversal #1 da spec [00-overview.md](./00-overview.md) (remoção integral de fluxos biométricos por tratar-se de aplicação web), **nenhum** componente ou token biométrico será adicionado ao Design System.

---

## 8. Acessibilidade e Desempenho

- **Foco e Teclado (`vuejs-accessibility`):**
  - Todos os botões em `ButtonMatrixSection.vue`, o `<select>` e o `<input type="date">` em `FormInputsSection.vue` recebem `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default`.
  - `FormInputsSection.vue` associa `<label :for="...">` com `useId()` único e `AppUnitInput` expõe `aria-invalid` + `aria-describedby` vinculados a `role="alert"`.
  - Decoradores visuais (quadrados `size-3` nos `h2` e divisores) mantêm `aria-hidden="true"`.
  - Todos os 5 indicadores de status offline exibem **rótulo textual explícito** (`Sincronizado`, `Pendente`, `Sincronizando`, `Erro`, `Conflito`), não dependendo exclusivamente de cor.
- **Contraste e Movimento:**
  - Mantém contraste mínimo `>= 4.5:1` nos textos secundários (`#9ca3af` sobre `#1d1d20` / `#141416`) e `>= 14:1` nos títulos (`#ffffff` / `#f3f4f6`).
  - Animação de pulso nos previews de status respeita `@media (prefers-reduced-motion: reduce)` definida em `app/assets/css/main.css` (`01`).
- **Alvos de Toque e Anti-Zoom iOS:**
  - Botões da matriz em `< sm`: `min-h-12` (`48px`) e `w-full`, atendendo ao padrão cabine do protótipo (`>= 48px`) e superando os `44px` mínimos WCAG/Apple HIG.
  - `<select>`, `<input type="date">` e `<input>` interno do `AppUnitInput` usam `text-base sm:text-sm` (`16px` no smartphone, prevenindo auto-zoom do iOS Safari) e altura `min-h-12 sm:min-h-10`.
- **Imagens / SVG e Listas:**
  - Zero imagens bitmap; apenas ícones `lucide` leves em `serverBundle` e CSS puro.
  - Listas estáticas de `7` tokens e `5` status dispensam virtualização, garantindo SSR rápido e zero custo de hidratação.

---

## 9. Estratégia de Testes

1. **Testes de Componente / Integração Nuxt (`test/nuxt/layout.spec.ts` / `test/nuxt/design-system.spec.ts`):**
   - Preservar os assertions existentes em `test/nuxt/layout.spec.ts` (`L137–171` e `L250–258`: títulos das 4 seções, visibilidade condicional de `nav-design-system` para `isDev: true/false`, mensagem `'Erro: KM final não pode retroceder'`).
   - Validar presença dos 7 tokens de `ColorPaletteSection`, classes responsivas estruturais (`min-[380px]:grid-cols-2`, `md:grid-cols-4`, `xl:grid-cols-7`, `text-base sm:text-sm` nos inputs/select nativos, `min-h-12` e `w-full sm:w-auto` nos botões, `flex-col sm:flex-row` nos cabeçalhos tipográficos).
   - Validar renderização da subseção de status offline contendo explicitamente os **5 status canônicos** (`pendente`, `sincronizando`, `sincronizado`, `erro`, `conflito`) e ausência de duplicação de `data-testid="sync-status-indicator"`.
   - Validar interatividade local (`v-model`) em `<select>` e `<input type="date">` sem disparar chamadas `$fetch` ou `useApiFetch`.
2. **Testes E2E (`test/e2e/navigation.spec.ts` e suíte responsiva):**
   - **Produção (build E2E padrão em `390×844` e `1280×800`):** Preservar `navigation.spec.ts` (`L61–71`) garantindo que `/design-system` redireciona para `/` e que nem `AppSidebar` nem `AppMobileTopBar` exibem o link `SPEC`.
   - **Modo `dev` (verificação responsiva em `320×568`, `390×844`, `1024×768` e `1280×800`):**
     - `320×568` e `390×844` (mobile): confirmar `scrollWidth <= clientWidth` (`0` overflow horizontal), altura computada `>= 48px` nos botões/inputs/select e `fontSize >= 16px` nos controles de formulário.
     - `1024×768` (`lg`): confirmar `ColorPaletteSection` com `4` colunas ao lado da `AppSidebar` sem esmagar `oklch(...)`.
     - `1280×800` (`xl`): confirmar `7` colunas na paleta, `3` colunas nos formulários e botões inline sem regressão em relação ao baseline desktop.
3. **Cenários Offline / Sync (modo `dev`):**
   - Simular `context.setOffline(true)` estando em `/design-system` em cache: confirmar que os campos locais continuam editáveis e que zero mutações são enfileiradas na outbox do IndexedDB.
4. **Verificações Visuais:**
   - Inspeção de layout em `390×844` (comparando com `L410–540` do protótipo) e `1280×800`, verificando que a última seção (`ButtonMatrixSection`) não fica encoberta pela `AppMobileBottomNav` (`pb-24` do `<main>` em `default.vue`).

---

## 10. Gates da CONSTITUTION Aplicáveis

| Gate                                     | Verificação Aplicada a `06-design-system`                                                                                                                                                                                                                |
| :--------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **G1 (`format:check`)**                  | Prettier válido em `design-system.vue`, nos 4 componentes de `design-system/*` e nos testes atualizados.                                                                                                                                                 |
| **G2 (`lint`)**                          | `0` erros e `0` warnings (`--max-warnings 0`): conformidade com `eslint-plugin-better-tailwindcss` (validar `min-[380px]:grid-cols-2` e token `shadow-amber-glow`) e `eslint-plugin-vuejs-accessibility` (labels, foco, semântica).                      |
| **G3 (`typecheck`)**                     | `vue-tsc` (`strict: true`, `exactOptionalPropertyTypes: true`) sem erros nas constantes tipadas e props opcionais consumidas de `TelemetrySyncBadge`/`ItemSyncBadge`.                                                                                    |
| **G4 (`max-lines` / complexidade)**      | Todos os `.vue` abaixo de **250 linhas** (`design-system.vue` ~45L, `ColorPaletteSection.vue` ~120L, `TypographySection.vue` ~65L, `FormInputsSection.vue` ~95L, `ButtonMatrixSection.vue` ~145L), complexidade `<= 10`, props `<= 8`, zero `z.object(`. |
| **G5 (`dup:check`)**                     | `jscpd <= 3%` — usar listas de dados (`PALETTE_TOKENS`, `SYNC_STATUS_DEMOS`) com `v-for` em vez de repetir markup de cards/badges.                                                                                                                       |
| **G6 (`unused:check`)**                  | `knip` sem exports ou helpers não utilizados.                                                                                                                                                                                                            |
| **G7 & G8 (`deps:check` / `test:arch`)** | Componentes em `app/components/design-system/*` sem qualquer chamada a `$fetch`, `useFetch`, `useAsyncData` ou `useApiFetch` (`no-restricted-globals`).                                                                                                  |
| **G9 (`test:coverage`)**                 | Cobertura `>= 90%` nos arquivos novos/alterados e cobertura global mantida acima dos pisos da §5.2.                                                                                                                                                      |
| **G10 (`build`)**                        | `npm run build` sem erros e sem expor a rota em produção.                                                                                                                                                                                                |
| **G11 (`audit:check`)**                  | Sem novas dependências adicionadas por esta spec.                                                                                                                                                                                                        |
| **G12 (`secrets:check`)**                | Zero segredos nos arquivos e exemplos estáticos.                                                                                                                                                                                                         |
| **G13 (`test:e2e`)**                     | Fluxo de bloqueio/redirecionamento em produção verde em mobile e desktop.                                                                                                                                                                                |
| **G14 (`test:load:smoke`)**              | Não aplicável (página restrita a `dev`, sem novos endpoints/queries).                                                                                                                                                                                    |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### Critérios de Aceite

- [ ] Em produção (`!import.meta.dev`), `/design-system` redireciona para `/` e nenhum link `SPEC` / `nav-design-system` é exibido na `AppSidebar` ou na `AppMobileTopBar`.
- [ ] Em `320px` e `390×844` (`base`), não há overflow horizontal (`scrollWidth <= clientWidth`), a paleta exibe `1` coluna `< 380px` e `2` colunas em `>= 380px`, os cabeçalhos tipográficos empilham em `< sm`, os controles de formulário usam `text-base` (`>= 16px`) e `min-h-12` (`>= 48px`), e os botões são `w-full min-h-12`.
- [ ] Em `1024px` (`lg`, com `AppSidebar` visível), `ColorPaletteSection` mantém `4` colunas (`md:grid-cols-4`) sem esmagar os valores `oklch(...)`, expandindo para `7` colunas apenas em `xl` (`>= 1280px`).
- [ ] Em `>= md` e `>= lg`, o visual desktop existente e os seletores/textos validados por testes (`screen-design-system`, títulos das 4 seções, erro `'Erro: KM final não pode retroceder'`) permanecem intactos.
- [ ] `ButtonMatrixSection.vue` exibe subseção de status de conexão/sync offline contemplando `TelemetrySyncBadge` (sem duplicar `data-testid="sync-status-indicator"`) e os **5 status canônicos** (`pendente`, `sincronizando`, `sincronizado`, `erro`, `conflito`) com rótulos textuais acessíveis.
- [ ] Todos os SFCs `.vue` da tela mantêm `< 250` linhas, zero `z.object(`, zero I/O direto e `npm run quality` aprovado com saída limpa.

### Dependências de Outras Specs

- **[`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md):** Shell responsivo `default.vue` (`AppMobileTopBar` com acesso `SPEC` em `dev`, `AppMobileBottomNav`, `pb-24`), tokens de sombra (`--shadow-amber-glow`), evolução de `AppUnitInput.vue` (`min-h-12 sm:min-h-10`, `text-base sm:text-sm`) e `AppRoadDivider.vue`.
- **[`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md):** Evolução das props de `TelemetrySyncBadge.vue`, criação de `ItemSyncBadge.vue` e contrato visual dos 5 status canônicos (`pendente`, `sincronizando`, `sincronizado`, `erro`, `conflito`).

### Pontos em Aberto

1. Confirmar com `eslint-plugin-better-tailwindcss` durante a implementação se `min-[380px]:grid-cols-2` é aceito sem alertas no Gate G2 ou se é preferível registrar `--breakpoint-xs: 23.75rem;` em `app/assets/css/main.css` (`xs:grid-cols-2`, alinhado à spec `01`).
2. Coordenar na spec `02` uma prop opcional em `TelemetrySyncBadge.vue` (ex.: `testId?: string`, mantendo `'sync-status-indicator'` como default) e suporte demonstrativo ao estado `sincronizado` em `ItemSyncBadge.vue` (ex.: `showSynced?: boolean`), evitando duplicidade de `data-testid` no DOM quando `/design-system` estiver aberta com a Sidebar montada.
3. Definir a estratégia de automação E2E em `dev` para `/design-system` (visto que o comando padrão `npm run test:e2e` executa contra build de produção, onde a rota redireciona para `/`), complementando com testes de componente em `@nuxt/test-utils`.

---

## 12. Sugestões Futuras / Fora de Escopo

- **Modo "Sol Forte" (`.sunlight-mode`):** Embora o subtítulo da Tela 1 no protótipo mencione `"contraste para sol forte"` (`L417`), o filtro CSS diurno `.sunlight-mode` pertence apenas à Tela 10 (`L1335–1341`) e foi mantido fora do escopo atual em [00-overview.md](./00-overview.md) (§9).
- **Playground de validação Zod interativa:** Demonstração ao vivo com `UForm` conectado a `tripPayloadSchema` / `expensePayloadSchema` fica postergada para iteração futura, mantendo `FormInputsSection.vue` enxuta e puramente demonstrativa nesta entrega.
