# 01 — Especificação Transversal: Fundação Responsiva (`fundacao-responsiva`)

> **Dona de:** `app/app.vue`, `app/app.config.ts`, `app/error.vue`, `app/assets/css/main.css`, `app/layouts/default.vue`, `AppSidebar.vue`, `AppTopBar.vue`, `AppMobileTopBar.vue` _(novo)_, `AppMobileBottomNav.vue` _(novo)_, `AppResponsiveOverlay.vue` _(novo)_, `AppRoadDivider.vue`, `AppUnitInput.vue`.
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (`L1–102`, `L179–180`, `L205–233`, `L357–381`, `L410–540`, `L666–687`)
> **Referência Desktop:** [estrada-desktop.html](../../estrada-desktop.html) (`L145–305`) e [raw_specs/02-design-system-e-layout.md](../raw_specs/02-design-system-e-layout.md)

---

## 1. Documentação Oficial Consultada (MCP `nuxt` e Skill `@nuxt/ui`)

- **`/docs/4.x/directory-structure/app/layouts`:** `app/layouts/default.vue` deve manter **um único elemento raiz** (ex.: `<div class="...">`) para preservar transições de layout e evitar erros de fragmento; `<slot />` renderiza a página ativa.
- **`/docs/4.x/guide/best-practices/hydration`:**
  - Não usar `v-if="window.innerWidth ..."` durante SSR para alternar navegação mobile vs desktop — usar classes responsivas CSS (`lg:hidden` / `hidden lg:flex`, `md:hidden` / `hidden md:block`) garantindo HTML idêntico entre servidor e cliente na hidratação.
  - Desabilitar detecção automática de números/datas/endereços no iOS Safari via meta tag `format-detection` em `nuxt.config.ts`.
  - Qualquer leitura de API de navegador (`matchMedia` em `AppResponsiveOverlay`) deve iniciar com valor determinístico compatível com SSR e atualizar apenas em `onMounted`.
- **`/docs/4.x/getting-started/error-handling`:** `app/error.vue` deve tratar falhas de navegação e erro de chunk JS em conexões instáveis, mantendo `min-h-dvh` e layout responsivo.
- **Skill `@nuxt/ui` v4 (`.nuxt/ui/drawer.ts` e `.nuxt/ui/modal.ts`):** `UDrawer` (`direction="bottom"`) e `UModal` oferecem slots `overlay`, `content`, `header`, `body` e `footer` compatíveis para encapsulamento em `AppResponsiveOverlay.vue`.

---

## 2. Breakpoints e Estratégia Mobile-First

Adota-se estritamente a escala padrão do Tailwind CSS v4 (mobile-first, sem CSS `@media` ad-hoc para breakpoints), alinhada à regra `eslint-plugin-better-tailwindcss`:

| Faixa      | Largura       | Papel no Sistema                                                                           | Mudança Estrutural Principal                                                                                                                                                                                      |
| :--------- | :------------ | :----------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`base`** | `320px–639px` | Smartphone retrato (referência `390×844` do protótipo; testado desde `320px` sem overflow) | 1 coluna, `AppMobileTopBar` + `AppMobileBottomNav`, listas em cards (`md:hidden`), overlays em `UDrawer`, Dashboard enxuto.                                                                                       |
| **`sm`**   | `>= 640px`    | Smartphone grande / paisagem                                                               | Grids auxiliares `sm:grid-cols-2`, fontes de inputs podem retornar a `sm:text-sm` mantendo `>= 16px` (`text-base`) em `< 640px`.                                                                                  |
| **`md`**   | `>= 768px`    | Tablet retrato                                                                             | `AppResponsiveOverlay` alterna para `UModal`; listagens alternam para `TripsDataTable` / `ExpensesDataTable` (`hidden md:block`); Dashboard exibe gráfico SVG e tabelas recentes (`hidden md:grid` / `md:block`). |
| **`lg`**   | `>= 1024px`   | Desktop padrão                                                                             | Shell `default.vue` alterna de `AppMobileTopBar` + `AppMobileBottomNav` (`lg:hidden`) para `AppSidebar` fixa `w-64` + `AppTopBar` (`hidden lg:flex`). **Zero regressão no desktop.**                              |
| **`xl`**   | `>= 1280px`   | Desktop amplo                                                                              | Colunas densas (ex.: `xl:grid-cols-7` em `ColorPaletteSection.vue`).                                                                                                                                              |

> **Micro-refinamentos dentro de `base` (`320px–399px`):** Em grids densos de 2 colunas (`SecondaryStatsGrid`, `ColorPaletteSection`, `PrintReportSummary`), specs de tela podem começar em `grid-cols-1` a `320px` e subir para 2 colunas via `min-[380px]:grid-cols-2` ou `min-[400px]:grid-cols-2` (validando compatibilidade com `eslint-plugin-better-tailwindcss` no Gate G2, ou promovendo `--breakpoint-xs` em `@theme` de `main.css`).

---

## 3. Tokens Reconciliados (Protótipo × `app/assets/css/main.css`) e Safe Areas

### 3.1 Tokens Night Highway (`@theme` e `:root, .dark`)

Os tokens existentes em [app/assets/css/main.css](../../app/assets/css/main.css) já cobrem a paleta principal do protótipo; serão estendidos apenas pelos valores de elevação e sombras presentes em `estrada-plus-prototype.html`:

```css
/* Trecho ilustrativo de adição em app/assets/css/main.css (@theme) */
@theme {
  /* Superfícies existentes + elevação intermediária do protótipo (L26) */
  --color-asphalt-elevated: #242428;

  /* Sombras de instrumento e glow do protótipo (L48-52) */
  --shadow-amber-glow: 0 0 20px -3px rgba(255, 180, 0, 0.35);
  --shadow-blue-glow: 0 0 20px -3px rgba(122, 168, 255, 0.3);
  --shadow-instrument: inset 0 1px 1px rgba(255, 255, 255, 0.06), 0 4px 12px rgba(0, 0, 0, 0.5);
}
```

- **Regra do Gate G2 (`better-tailwindcss`):** Nenhuma classe arbitrária repetida (como `shadow-[0_0_20px_...]`) deve proliferar nos componentes quando puder ser declarada como token em `@theme` ou `@utility` dentro de `app/assets/css/main.css`.
- **`prefers-reduced-motion`:** Em `@utility radar-pulse`, adicionar regra `@media (prefers-reduced-motion: reduce) { animation: none; }` para acessibilidade.

### 3.2 Viewport, iOS Meta Tags e Utilitários de Safe Area

Em `nuxt.config.ts` (`app.head.meta`), adicionar (respeitando `hydration` docs):

- `{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }`
- `{ name: 'format-detection', content: 'telephone=no, date=no, email=no, address=no' }`
- `{ name: 'theme-color', content: '#141416' }`

Em `app/assets/css/main.css`, declarar `@utility` validados pelo `better-tailwindcss` para safe areas de notch/barra de gestos em PWA standalone:

```css
/* Trecho ilustrativo de @utility em app/assets/css/main.css */
@utility pt-safe {
  padding-top: env(safe-area-inset-top, 0px);
}
@utility pb-safe {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
@utility px-safe {
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
}
```

### 3.3 `app/app.vue`, `app/app.config.ts` e `app/error.vue`

- **`app/app.vue`:**
  - Trocar `min-h-screen` por `min-h-dvh`.
  - Configurar `toaster` no `<UApp>` (ou posicionamento via `app.config.ts`) para garantir deslocamento acima da `AppMobileBottomNav` no mobile (ex.: `bottom-20 lg:bottom-4` ou `top-center`/`bottom-right` sem cobrir a barra inferior).
- **`app/app.config.ts`:** Adicionar cor semântica `warning: 'amber'` em `ui.colors` para badges de estado `pendente` / `conflito` na sincronização offline.
- **`app/error.vue`:**
  - Trocar `min-h-screen` por `min-h-dvh`, `p-6` por `p-4 sm:p-6`, `text-4xl` por `text-3xl sm:text-4xl`.
  - Ações inferiores em `flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between`, com alvos de toque `min-h-11` (`44px`).
  - Se `import.meta.client && !navigator.onLine`, exibir subtítulo explicativo orientando retorno para uma rota já em cache ou reconexão.

---

## 4. Shell de Navegação por Viewport (`app/layouts/default.vue`)

```text
< md / < lg (< 1024px)                       >= lg (>= 1024px)
┌──────────────────────────────────┐         ┌──────────┬────────────────────────────┐
│ AppMobileTopBar (sticky, pt-safe)│         │ AppSide  │ AppTopBar (sticky)         │
├──────────────────────────────────┤         │ bar      ├────────────────────────────┤
│ <main> (overflow-y-auto, p-4,    │         │ w-64     │ <main> (p-8, space-y-8)    │
│   pb-24 + pb-safe)               │         │ (hidden  │                            │
│                                  │         │  lg:flex)│   <slot />                 │
├──────────────────────────────────┤         │          │                            │
│ AppMobileBottomNav (fixed/shrink │         │          │                            │
│   bottom, 4 abas, pb-safe,       │         │          │                            │
│   lg:hidden)                     │         └──────────┴────────────────────────────┘
└──────────────────────────────────┘
```

### 4.1 Shell Desktop (`>= lg`) — Preservação Total

- `AppSidebar.vue` passa a receber `class="hidden lg:flex"` na raiz `<aside>`, mantendo `w-64 shrink-0`, todos os `data-testid` (`sidebar-nav`, `nav-dashboard`, `nav-trips`, `nav-expenses`, `nav-design-system`, `nav-settings`, `sidebar-trips-count`, `sidebar-expenses-count`, `logout-btn`) e o rodapé completo intactos.
- `AppTopBar.vue` passa a usar `hidden lg:flex`, preservando `top-bar`, `top-bar-breadcrumb`, `prev-month-btn`, `active-competence-label`, `next-month-btn`, `open-expense-modal-btn`, `open-trip-modal-btn` intactos para testes E2E desktop e navegadores `>= 1024px`.
- O container raiz em `default.vue` troca `h-screen` por `h-dvh` (`flex h-dvh flex-col lg:flex-row overflow-hidden`), mantendo a montagem global de `TripFormModal` (`07`) e `ExpenseFormModal` (`08`) enriquecidos com props `isOnline`, `syncStatus` e callback opcional `@delete` / confirmação de exclusão para o fluxo mobile.

### 4.2 `AppMobileTopBar.vue` (`lg:hidden`) — Novo

Baseado no topo da Tela 4 (`L666–687`) e adaptado para todas as rotas operacionais (`< lg`):

- **Linha superior (`px-4 py-2.5 pt-safe`, `border-b border-asphalt-border bg-asphalt-surface/95 backdrop-blur-sm`):**
  - Esquerda: Monograma `E+` (`size-8 rounded-sm bg-amber-default text-asphalt-bg font-display font-bold`) + título dinâmico da rota (`PAINEL`, `VIAGENS`, `DESPESAS`, `AJUSTES`, `DESIGN` — `truncate`).
  - Direita: Pill compacta de sync (`TelemetrySyncBadge` em modo compacto clicável ou badge clicável que leva a `/settings#offline-sync` com indicador `ONLINE`/`OFFLINE` + contador de pendências/conflitos) + botão de acesso rápido a `/settings` (`min-w-11 min-h-11`, `aria-label="Configurações e perfil"`).
- **Sub-barra global de Competência Mensal (`px-4 py-1.5 bg-asphalt-bg border-b border-asphalt-border`):**
  - Exibe `<button aria-label="Mês anterior">` (`min-w-11 min-h-11`), `<span class="font-mono text-xs font-semibold uppercase">{{ formattedMonthLabel }}</span>` e `<button aria-label="Próximo mês">` (`min-w-11 min-h-11`), além de atalho sutil `+` em `/trips` e `/expenses` ou delegação para a barra da página/CTAs.
  - Em `default.vue`, como `AppTopBar` está oculta (`hidden lg:flex`), os botões de competência garantem que o motorista possa trocar o mês em qualquer página no mobile sem conflito de `data-testid` (usar sufixo `mobile-*`, ex.: `mobile-prev-month-btn`, `mobile-active-competence-label`, `mobile-next-month-btn` para não gerar duplicidade nos testes desktop que chamam `getByTestId('prev-month-btn')`!).
  - **Ponto crítico de acessibilidade/testes:** Como `AppTopBar` usa `hidden lg:flex` e `AppMobileTopBar` usa `lg:hidden`, manter `data-testid` distintos evita ambiguidade no Playwright `strict mode`.

### 4.3 `AppMobileBottomNav.vue` (`lg:hidden`) — Novo

Replica fielmente `getBottomNav(activeTab)` do protótipo (`L357–381`):

- **Container:** `<nav aria-label="Navegação inferior" data-testid="mobile-bottom-nav" class="shrink-0 z-30 border-t border-asphalt-border bg-asphalt-bg px-2 pt-1.5 pb-safe lg:hidden">` com `grid grid-cols-4`.
- **4 Abas (ordem exata do protótipo):**
  1. `Painel` (`/`, `i-lucide-home`): ativo em `text-amber-default`.
  2. `Viagens` (`/trips`, `i-lucide-map`): ativo em `text-amber-default`, com micro-badge numérico (`tripsCount`) no canto superior direito do ícone.
  3. `Despesas` (`/expenses`, `i-lucide-receipt`): ativo em `text-expense-blue` (cor semântica azul do protótipo `L370`), com micro-badge numérico (`expensesCount`).
  4. `Ajustes` (`/settings`, `i-lucide-settings`): ativo em `text-amber-default`, com ponto indicador de pendências/conflitos offline (`pendingCount + conflictCount > 0`).
- **Ergonomia:** Cada `<NuxtLink>` ocupa a célula inteira com `min-h-14` (`56px` de altura total), `flex flex-col items-center justify-center gap-1`, ícone `size-5` e rótulo `font-mono text-[10px] font-semibold tracking-tight`. Usa `aria-current="page"` quando ativo.
- **Nota sobre `/design-system` em `dev`:** Para não violar as 4 abas fixas do protótipo na Bottom Bar, em `import.meta.dev` um link discreto para `/design-system` fica acessível dentro de `AppMobileTopBar` (badge `SPEC`) ou no final de `/settings`.

---

## 5. Ergonomia, Alvos de Toque e Orientação

1. **Alvos de toque (`>= 44×44 px` mínimo, `48–56 px` no padrão cabine do protótipo):**
   - Botões iconográficos (`prev-month-btn`, `next-month-btn`, `logout-btn`, ações de card editar/excluir, fechar overlay): mínimo `min-h-11 min-w-11` (`44×44 px`) em `< md`/`< lg`.
   - Inputs de formulário, `<select>` e chips segmentados de categoria: `min-h-12` (`48 px`, diretriz `L180` / `L474` do protótipo).
   - CTAs primários mobile (Login, Quick Actions do Dashboard, Salvar Viagem/Despesa): `h-14` (`56 px`) em `< md`.
2. **Prevenção de auto-zoom no iOS Safari:**
   - Todos `<input>`, `<select>` e `<textarea>` em `< sm` DEVEM usar `text-base sm:text-sm` (ou `text-base sm:text-xs` em barras de filtro), garantindo `font-size >= 16px` em smartphones enquanto preservam a densidade desktop em `>= sm`.
3. **Teclados virtuais e `inputmode`:**
   - Campos numéricos inteiros (odômetro `kmStart`, `kmEnd`): `type="number" inputmode="numeric"`.
   - Campos monetários/decimais (`freightValueReais`, `tollCostReais`, `fuelLiters`, `fuelCostReais`, `amountReais`, `cargoWeightTons`): `type="number" inputmode="decimal" step="any"`.
4. **Orientação Retrato / Paisagem e Teclado Virtual:**
   - Uso de `h-dvh` / `min-h-dvh` em vez de `h-screen` / `min-h-screen` evita corte pela barra de endereços retrátil do Safari/Chrome e adapta a altura útil quando o teclado virtual sobe.
   - Em paisagem mobile (`max-h-[500px]`), headers compactos e corpos roláveis (`flex-1 overflow-y-auto`) impedem que botões fiquem inacessíveis fora da viewport.

---

## 6. Padrões Transversais de Componentes

### 6.1 Modais → Bottom Sheets (`AppResponsiveOverlay.vue` — Novo)

Responsável por transformar **todos os modais de cadastro/edição/confirmação** em Bottom Sheets ergonômicos abaixo de `md` (`< 768px`) e preservar o `UModal` em `>= md`:

```ts
// Assinatura ilustrativa — app/components/layout/AppResponsiveOverlay.vue
// Props: title: string; description?: string; tone?: 'amber' | 'expense' | 'danger'
//        desktopSize?: 'md' | 'xl' | '2xl'; portal?: boolean
// Model: open = defineModel<boolean>('open', { default: false })
// Slots: #header-icon, #default (body), #footer
```

- **Detecção responsiva segura para SSR (Hydration-Safe):**
  - Inicia `isMobileViewport = ref(false)` no SSR para coincidir com markup padrão e, dentro de `onMounted`, conecta `window.matchMedia('(max-width: 767px)')` com `addEventListener('change', ...)`.
  - Como os overlays só abrem por interação do usuário após a hidratação (`v-model:open`), não há risco de _hydration mismatch_.
- **Modo Mobile (`< md` — `UDrawer`):**
  - `direction="bottom"`, `:inset="false"`, `:ui` aplicando borda superior `border-t-2` na cor do `tone` (`border-amber-default/70`, `border-expense-blue/70` ou `border-highway-red/60`), `bg-asphalt-surface`, `max-h-[94dvh] rounded-t-xl`.
  - Estrutura interna em 3 zonas: **Handle + Header fixo** (com botão fechar `min-w-11 min-h-11` e título `font-display uppercase`), **Body rolável** (`flex-1 overflow-y-auto px-4 py-4`) e **Footer sticky** (`shrink-0 border-t border-asphalt-border bg-asphalt-bg px-4 pt-3 pb-safe`).
- **Modo Desktop (`>= md` — `UModal`):**
  - Mantém exatamente o visual, largura (`max-w-md`, `max-w-xl`, `max-w-2xl`), bordas e `role="dialog"` atuais, preservando tecla `Escape` e todos os testes E2E/Nuxt existentes.

### 6.2 Tabelas → Cards/Listas no Mobile (`hidden md:block` / `md:hidden`)

- **Desktop / Tablet (`>= md`):** `TripsDataTable.vue` e `ExpensesDataTable.vue` permanecem montadas e intactas (`hidden md:block`).
- **Smartphone (`< md`):** Componentes dedicados (`TripsMobileList.vue`, `ExpensesMobileList.vue`) renderizam lista vertical de cards (`md:hidden`) inspirada nas Telas 7 (`L1048–1106`) e 8 (`L1143–1202`), com:
  - Resumo de totais em card separado acima/abaixo da lista (substituindo `<tfoot>` inacessível sem tabela).
  - Controles de ordenação e filtros adaptados fora do `<thead>`.
  - Ações de editar/excluir com área de toque `>= 44×44 px` (ou toque no card abrindo o Sheet de edição como na Tela 9).
  - `ItemSyncBadge` integrado no cabeçalho de cada card quando houver pendência/erro/conflito.

### 6.3 Formulários e `AppUnitInput.vue`

- Grids de formulário usam `grid-cols-1 gap-4 md:grid-cols-2` (ou `grid-cols-2 md:grid-cols-4` no box de odômetro para parear `KM Inicial` / `KM Final`).
- **`AppUnitInput.vue`:**
  - Caixa com `min-h-12 sm:min-h-10`; `<input>` com `text-base sm:text-sm` (`16px` mobile); prefixo/sufixo com `shrink-0 whitespace-nowrap`; mensagens de erro/hint com `text-xs sm:text-[10px]`.
  - Preserva 100% da API (`modelValue`, `id`, `label`, `prefix`, `suffix`, `tone`, `error`, `disabled`, `active`, slot `#hint`).

---

## 7. Acessibilidade, Desempenho e Gates

- **Contraste & Foco (`vuejs-accessibility`):** Todo botão e link interativo possui `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default`, texto legível (`>= 4.5:1` sobre `#141416`/`#1d1d20`) e `aria-label` em botões só-ícone.
- **Semântica:** `<header>`, `<nav aria-label="...">`, `<main>`, `<h1>` único por página e `<NuxtRouteAnnouncer />` no root.
- **Desempenho:** Sem bibliotecas pesadas de layout JS; alternância de visualização feita por Tailwind CSS (`hidden md:block` / `md:hidden` / `lg:hidden`) com DOM enxuto e `< 250` linhas por SFC `.vue`.
- **Gates aplicáveis:** **G1** (`format:check`), **G2** (`lint` — atenção especial ao `better-tailwindcss`, `vuejs-accessibility` e `max-lines <= 250`), **G3** (`typecheck`), **G5** (`dup:check`), **G7/G8** (`deps:check`/`test:arch` — `AppMobileTopBar`/`AppMobileBottomNav` não chamam `useApiFetch`), **G9** (`test:coverage >= 90%` em código novo), **G13** (`test:e2e` em viewports `390×844` e `1280×800`).

---

## 8. Critérios de Aceite e Pontos em Aberto

### Checklist de Aceite

- [ ] Zero overflow horizontal (`scrollWidth <= clientWidth`) em todas as páginas nas larguras `320px`, `390px`, `768px`, `1024px` e `1440px`.
- [ ] Em `< 1024px`, `AppSidebar` e `AppTopBar` ficam ocultos e o shell exibe `AppMobileTopBar` + `AppMobileBottomNav` (4 abas + badges + safe areas).
- [ ] Em `>= 1024px`, layout e comportamento desktop existentes são preservados sem regressão visual ou funcional.
- [ ] Todos os botões, links, abas, inputs e filtros em `< 768px` atingem alvo de toque mínimo `44×44 px` (`min-h-11`), e inputs usam `text-base` (`16px`) no mobile sem causar zoom automático no iOS.
- [ ] `AppResponsiveOverlay` abre `UDrawer` (bottom sheet) em `< 768px` e `UModal` em `>= 768px`, sem erros de hidratação SSR.

### Pontos em Aberto

- Confirmar durante a implementação a classe exata do posicionamento do `UToaster` em `app.vue`/`app.config.ts` para não sobrepor a `AppMobileBottomNav` em `390×844`.
- Definir o tamanho de ícone/splash do manifesto PWA (`192×192`, `512×512`) reutilizando o emblema `E+` do protótipo (detalhado na spec `02`).
