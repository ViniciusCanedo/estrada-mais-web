# 00 — Visão Geral: Especificações de Responsividade & Offline-First (`Estrada+`)

> **Status:** Especificação técnica (Fase 1/2 — sem alteração de código-fonte ou dependências)
> **Base normativa:** [AGENTS.md](../../AGENTS.md) · [CONSTITUTION.md](../../.agents/CONSTITUTION.md) (v2.0.0) · [docs/raw_specs/](../raw_specs/00-overview.md)
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (`1.483` linhas)
> **Referência Desktop:** [estrada-desktop.html](../../estrada-desktop.html) (`1.783` linhas) e implementação atual em `app/` (`57` arquivos)

---

## 1. Objetivo e Escopo

Este conjunto de especificações define o plano técnico para tornar o sistema web **Estrada+** totalmente **responsivo (mobile-first baseado em `estrada-plus-prototype.html`)** e **offline-first nos cadastros operacionais (Viagens e Despesas)**, garantindo **zero regressão no desktop** já implementado e **100% de aderência** aos 14 _Quality Gates_ da [CONSTITUTION.md](../../.agents/CONSTITUTION.md).

---

## 2. Documentação Oficial Consultada via MCP `nuxt`

Todos os padrões Nuxt 4 e decisões arquiteturais adotadas nestas specs foram conferidos na documentação oficial via servidor MCP `nuxt`:

| Tópico                  | Recurso / Caminho Consultado no MCP `nuxt`                | Padrão Oficial Adotado nas Specs                                                                                                                                                                                                                                    |
| :---------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Layouts Nuxt 4**      | `/docs/4.x/directory-structure/app/layouts`               | Uso de `<NuxtLayout>` em `app/app.vue`, raiz única nos layouts (`default.vue`, `auth.vue`, `print.vue`) e alternância responsiva dentro do shell sem trocar layout por JS no SSR.                                                                                   |
| **Composables**         | `/docs/4.x/directory-structure/app/composables`           | Auto-import apenas na raiz de `app/composables/` com prefixo `use*` e retorno explicitamente tipado.                                                                                                                                                                |
| **Data Fetching**       | `/docs/4.x/getting-started/data-fetching`                 | `useApiFetch` (`useFetch`) com chave estável para leitura SSR/CSR e `$fetch` exclusivo para mutações imperativas / sync da outbox em eventos ou watchers de rede.                                                                                                   |
| **Hidratação SSR/CSR**  | `/docs/4.x/guide/best-practices/hydration`                | Proibição de `v-if="window.innerWidth ..."` no SSR; uso de classes CSS (`md:hidden` / `hidden md:block`, `lg:hidden` / `hidden lg:flex`), `onMounted` para APIs de browser (`navigator.onLine`, IndexedDB, `matchMedia`) e meta `format-detection` para iOS Safari. |
| **Tratamento de Erros** | `/docs/4.x/getting-started/error-handling`                | `error.vue`, `<NuxtErrorBoundary>`, `createError` (`statusMessage` ASCII + `message` em `pt-BR`) e tratamento de falha de chunks JS quando offline.                                                                                                                 |
| **Módulos Oficiais**    | `list-modules` / `get-module` (`vite-pwa-nuxt`, `vueuse`) | Adoção de `@vite-pwa/nuxt` (Workbox / Web Manifest, MIT) para PWA/Service Worker; dispensa de `@vueuse/nuxt` em favor de composable nativo leve e `idb` (ISC) conforme §7 da Constituição.                                                                          |

---

## 3. Prova de Leitura Integral (Fase 0)

### 3.1 Protótipo Mobile (`estrada-plus-prototype.html` — `1.483` linhas via `wc -l`)

O arquivo foi dividido em **4 faixas contíguas, sem lacunas e sem sobreposição**, lidas integralmente em paralelo por 4 subagentes `research`:

| Faixa (Linhas) |     Linhas Lidas      |     Subagente     | Telas / Seções / Funções Encontradas (Fronteiras Consolidadas)                                                                                                                                                                                                                                                                                                                                         |
| :------------- | :-------------------: | :---------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1–370`        |         `370`         | `P1` (`715f2985`) | Head, tokens OKLCH/Tailwind (`L1–102`); Header do Estúdio + `#screen-selector-strip` (`L106–162`); Simulador Android `390×844` + Briefing (`L170–239`); Modo Mural (`L244–259`); estado JS, `setViewMode`, `toggleSunlight`, `switchScreen` (`L266–355`); **início** de `getBottomNav` (`L357–370` → continua em `P2`).                                                                                |
| `371–740`      |         `370`         | `P2` (`27796aad`) | **Fim** de `getBottomNav` (`L371–381` ← de `P1`); `toggleSync` (`L383–387`); `updateTripCalc` (`L389–408`); **Tela 1** `renderDesignSystem` (`L410–540`); **Tela 2** `renderLogin` (`L542–601`, botão biometria `L593–596`); **Tela 3** `renderBiometrics` (`L603–648`); **início** da **Tela 4** `renderDashboard` (`L650–740`: Header, Seletor Mensal, Hero Custo/KM e KPIs 1–3 → continua em `P3`). |
| `741–1110`     |         `370`         | `P3` (`b065a54a`) | **Fim** da **Tela 4** `renderDashboard` (`L741–794` ← de `P2`: KPIs 4–7, CTAs inferiores `L777–787`, `getBottomNav`); **Tela 5** `renderLogTrip` (`L796–928`); **Tela 6** `renderLogExpense` (`L930–1020`); **início** da **Tela 7** `renderTripsHistory` (`L1022–1110`: Header, filtro de meses, 3 cards de viagem → continua em `P4`).                                                               |
| `1111–1483`    |         `373`         | `P4` (`62972a0a`) | **Fim** da **Tela 7** `renderTripsHistory` (`L1111–1115` ← de `P3`); **Tela 8** `renderExpenseHistory` (`L1118–1211`); **Tela 9** `renderDetailEdit` (`L1214–1296`); **Tela 10** `renderSettings` (`L1299–1389`, toggle biométrico `L1327–1333`); `renderActiveScreen` (`L1392–1430`); `renderGalleryGrid` (`L1433–1475`); `DOMContentLoaded` e fechamento HTML (`L1478–1483`).                        |
| **Total**      | **`1.483` / `1.483`** |       **4**       | **Cobertura de 100% do arquivo (`370 + 370 + 370 + 373 = 1.483`)**                                                                                                                                                                                                                                                                                                                                     |

### 3.2 Código Atual em `app/` (`57` arquivos — `6.764` linhas totais)

| Lote       | Subagente  | Arquivos Lidos Integralmente (com contagem de linhas verificada)                                                                                                                                                                                                                                                                                                                                                                  |
| :--------- | :--------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A1** (8) | `c31c750d` | `app/app.vue` (`12`), `app/app.config.ts` (`11`), `app/error.vue` (`47`), `app/assets/css/main.css` (`113`), `app/layouts/default.vue` (`164`), `app/layouts/auth.vue` (`43`), `app/layouts/print.vue` (`24`), `app/middleware/auth.global.ts` (`29`)                                                                                                                                                                             |
| **A2** (8) | `e2aeaed2` | `app/components/layout/AppSidebar.vue` (`222`), `app/components/layout/AppTopBar.vue` (`86`), `app/components/layout/TelemetrySyncBadge.vue` (`52`), `app/components/ui/AppRoadDivider.vue` (`14`), `app/components/ui/AppUnitInput.vue` (`152`), `app/pages/login.vue` (`125`), `app/pages/forgot-password.vue` (`116`), `app/pages/reset-password.vue` (`147`)                                                                  |
| **A3** (8) | `c1fe0d99` | `app/pages/index.vue` (`139`), `app/pages/reports/print.vue` (`265`), `app/components/dashboard/CostTrendSvgChart.vue` (`163`), `app/components/dashboard/HeroCostCard.vue` (`128`), `app/components/dashboard/RecentExpensesTableCard.vue` (`75`), `app/components/dashboard/RecentSectionCard.vue` (`57`), `app/components/dashboard/RecentTripsTableCard.vue` (`67`), `app/components/dashboard/SecondaryStatsGrid.vue` (`49`) |
| **A4** (7) | `12c50f92` | `app/pages/trips.vue` (`185`), `app/components/trips/TripDeleteModal.vue` (`70`), `app/components/trips/TripFormModal.vue` (`262`), `app/components/trips/TripOdometerBox.vue` (`89`), `app/components/trips/TripTelematicsPreview.vue` (`87`), `app/components/trips/TripsDataTable.vue` (`203`), `app/components/trips/TripsFilterBar.vue` (`156`)                                                                              |
| **A5** (5) | `b4f206f7` | `app/pages/settings.vue` (`168`), `app/components/settings/AccountingExportCard.vue` (`49`), `app/components/settings/DriverProfileForm.vue` (`134`), `app/components/settings/SecurityCredentialsForm.vue` (`133`), `app/components/settings/TelemetryTargetsCard.vue` (`142`)                                                                                                                                                   |
| **A6** (5) | `c7d298e4` | `app/pages/design-system.vue` (`41`), `app/components/design-system/ButtonMatrixSection.vue` (`52`), `app/components/design-system/ColorPaletteSection.vue` (`116`), `app/components/design-system/FormInputsSection.vue` (`88`), `app/components/design-system/TypographySection.vue` (`57`)                                                                                                                                     |
| **A7** (8) | `bfaefa35` | `app/pages/expenses.vue` (`126`), `app/components/expenses/ExpenseFormModal.vue` (`257`), `app/components/expenses/ExpensesCategoryBar.vue` (`50`), `app/components/expenses/ExpensesDataTable.vue` (`152`), `app/composables/useExpenses.ts` (`260`), `app/composables/useTrips.ts` (`215`), `app/composables/useDashboard.ts` (`141`), `app/composables/useDriverSettings.ts` (`99`)                                            |
| **A8** (8) | `ad2408f8` | `app/composables/useApiFetch.ts` (`19`), `app/composables/useAuthSession.ts` (`204`), `app/composables/useCompetencePeriod.ts` (`52`), `app/composables/useGlobalModals.ts` (`40`), `app/composables/useTelemetrySync.ts` (`199`), `app/utils/dashboard.ts` (`330`), `app/utils/expenses.ts` (`206`), `app/utils/formatters.ts` (`82`)                                                                                            |

> [!WARNING]
> **Alerta de dívida pré-existente em limites da §4.1 (`max-lines`):**
> `TripFormModal.vue` (`262` linhas), `ExpenseFormModal.vue` (`257` linhas), `reports/print.vue` (`265` linhas) e `app/utils/dashboard.ts` (`330` linhas) já superam ou tangenciam o teto físico de `250` linhas (`.vue`) / `300` linhas (`.ts`). As specs `07`, `08`, `10` e `11` determinam extração obrigatória de subcomponentes/helpers ao tocar nesses arquivos para garantir aprovação no Gate G4 (`eslint . --max-warnings 0`).

---

## 4. Mapeamento Protótipo × Páginas Nuxt

| Tela no Protótipo (`estrada-plus-prototype.html`)          |         Faixa          | Página / Componente Nuxt                                 |                 Tipo de Relação                 | Spec                                                       |
| :--------------------------------------------------------- | :--------------------: | :------------------------------------------------------- | :---------------------------------------------: | :--------------------------------------------------------- |
| **Shell Global Mobile** (`getBottomNav`, Top Header, Sync) | `L357–381`, `L666–687` | `layouts/default.vue`, `AppSidebar.vue`, `AppTopBar.vue` |                   Transversal                   | [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md) |
| **1. Design System Estrada+**                              |       `L410–540`       | `app/pages/design-system.vue`                            |           **1:1** (restrito a `dev`)            | [`06-design-system.md`](./06-design-system.md)             |
| **2. Login / Criar Conta**                                 |       `L542–601`       | `app/pages/login.vue`                                    |     **1:1** (sem Criar Conta/CPF/Biometria)     | [`03-login.md`](./03-login.md)                             |
| **3. Desbloqueio Biométrico**                              |       `L603–648`       | _Nenhuma_                                                |         **Removida** (web, não nativo)          | [`03-login.md`](./03-login.md)                             |
| **4. Dashboard / Relatório Mensal**                        |       `L650–794`       | `app/pages/index.vue`                                    |    **1:1** (enxuto `< md`, completo `>= md`)    | [`10-painel-principal.md`](./10-painel-principal.md)       |
| **5. Lançar Viagem**                                       |       `L796–928`       | `TripFormModal.vue` (via `AppResponsiveOverlay`)         |    **Subfluxo Sheet `< md` / Modal `>= md`**    | [`07-viagens.md`](./07-viagens.md)                         |
| **6. Lançar Despesa**                                      |      `L930–1020`       | `ExpenseFormModal.vue` (via `AppResponsiveOverlay`)      |    **Subfluxo Sheet `< md` / Modal `>= md`**    | [`08-despesas.md`](./08-despesas.md)                       |
| **7. Histórico de Viagens**                                |      `L1022–1115`      | `app/pages/trips.vue`                                    |     **1:1** (Cards `< md` / Table `>= md`)      | [`07-viagens.md`](./07-viagens.md)                         |
| **8. Histórico de Despesas**                               |      `L1118–1211`      | `app/pages/expenses.vue`                                 |     **1:1** (Cards `< md` / Table `>= md`)      | [`08-despesas.md`](./08-despesas.md)                       |
| **9. Detalhe & Edição de Viagem**                          |      `L1214–1296`      | `TripFormModal.vue` (edição) + `TripDeleteModal.vue`     |    **Subfluxo Sheet `< md` / Modal `>= md`**    | [`07-viagens.md`](./07-viagens.md)                         |
| **10. Configurações**                                      |      `L1299–1389`      | `app/pages/settings.vue`                                 | **1:1** (read-only offline + `OfflineSyncCard`) | [`09-configuracoes.md`](./09-configuracoes.md)             |
| _Sem tela no protótipo_                                    |           —            | `app/pages/forgot-password.vue`                          |            **Página sem protótipo**             | [`04-forgot-password.md`](./04-forgot-password.md)         |
| _Sem tela no protótipo_                                    |           —            | `app/pages/reset-password.vue`                           |            **Página sem protótipo**             | [`05-reset-password.md`](./05-reset-password.md)           |
| _Sem tela no protótipo_                                    |           —            | `app/pages/reports/print.vue`                            |            **Página sem protótipo**             | [`11-relatorio-impressao.md`](./11-relatorio-impressao.md) |

---

## 5. Lista de Specs e Ordem de Implementação

```mermaid
flowchart TD
    S00["00-overview"] --> S01["01-fundacao-responsiva"]
    S00 --> S02["02-offline-sincronizacao"]
    S01 --> S02
    S01 --> S03["03-login"]
    S02 --> S03
    S03 --> S04["04-forgot-password"]
    S03 --> S05["05-reset-password"]
    S01 --> S06["06-design-system"]
    S02 --> S06
    S01 --> S07["07-viagens"]
    S02 --> S07
    S01 --> S08["08-despesas"]
    S02 --> S08
    S07 --> S09["09-configuracoes"]
    S08 --> S09
    S07 --> S10["10-painel-principal"]
    S08 --> S10
    S09 --> S10
    S10 --> S11["11-relatorio-impressao"]
```

| Ordem  | Arquivo                                                        | Tipo                       | Escopo Principal                                                                                                                                                                                                                                               |
| :----: | :------------------------------------------------------------- | :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **00** | [`00-overview.md`](./00-overview.md)                           | Índice                     | Cobertura Fase 0, mapeamento, donos únicos, decisões transversais e glossário.                                                                                                                                                                                 |
| **01** | [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md)     | Transversal                | Breakpoints, tokens + safe areas, shell `default.vue` (`AppMobileTopBar`, `AppMobileBottomNav`, `AppSidebar`), `AppResponsiveOverlay`, touch targets (`44–56px`), `AppUnitInput`, padrão Tabela → Cards, acessibilidade.                                       |
| **02** | [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) | Transversal                | `@vite-pwa/nuxt`, IndexedDB (`idb`), outbox (`pendente`, `sincronizando`, `sincronizado`, `erro`, `conflito`), validação Zod, gatilhos de rede, contrato API + mudanças Drizzle/Repo/Service/Endpoint, conflitos (`409`), UX de sync, sessão offline e testes. |
| **03** | [`03-login.md`](./03-login.md)                                 | Tela (`/login`)            | Dona de `layouts/auth.vue`, ergonomia mobile do login, remoção formal da biometria, aviso sem rede.                                                                                                                                                            |
| **04** | [`04-forgot-password.md`](./04-forgot-password.md)             | Tela (`/forgot-password`)  | Fluxo de solicitação de Magic Link responsivo e bloqueio informativo offline.                                                                                                                                                                                  |
| **05** | [`05-reset-password.md`](./05-reset-password.md)               | Tela (`/reset-password`)   | Fluxo de redefinição de senha via `?token=` responsivo e tratamento offline.                                                                                                                                                                                   |
| **06** | [`06-design-system.md`](./06-design-system.md)                 | Tela (`/design-system`)    | Catálogo vivo responsivo (`dev`) + estados de sync/offline e touch targets.                                                                                                                                                                                    |
| **07** | [`07-viagens.md`](./07-viagens.md)                             | Tela (`/trips`) + Sheet    | `TripsFilterBar`, `TripsDataTable` (`>= md`), `TripsMobileList` (`< md`), `TripFormModal`/`TripFormBody`, `TripOdometerBox`, `TripTelematicsPreview`, `TripDeleteModal`, outbox + despesas vinculadas otimistas.                                               |
| **08** | [`08-despesas.md`](./08-despesas.md)                           | Tela (`/expenses`) + Sheet | `ExpensesCategoryBar`, `ExpensesDataTable` (`>= md`), `ExpensesMobileList` (`< md`), `ExpenseFormModal`/`ExpenseFormBody`, outbox + `fuelLiters` condicional + contadores otimistas.                                                                           |
| **09** | [`09-configuracoes.md`](./09-configuracoes.md)                 | Tela (`/settings`)         | Remoção de `settings-biometric-note` e toggle biométrico; `DriverProfileForm`, `SecurityCredentialsForm`, `TelemetryTargetsCard` (read-only offline); `AccountingExportCard`; Logout mobile; dona de `OfflineSyncCard.vue`.                                    |
| **10** | [`10-painel-principal.md`](./10-painel-principal.md)           | Tela (`/`)                 | Dashboard mobile enxuto (`< md`: Hero + 8 KPIs + `DashboardMobileQuickActions`), completo `>= md` (`CostTrendSvgChart` sem distorção + tabelas recentes), overlay otimista offline sobre cache.                                                                |
| **11** | [`11-relatorio-impressao.md`](./11-relatorio-impressao.md)     | Tela (`/reports/print`)    | Dona de `layouts/print.vue`, extração de seções (`<= 250L`), pré-visualização mobile responsiva preservando A4 `@media print`, leitura offline de cache local.                                                                                                 |

---

## 6. Matriz de Componentes Compartilhados e Donos Únicos

Cada componente, layout ou módulo compartilhado pertence a **uma única spec dona**; demais specs apenas referenciam a dona e descrevem variações locais de uso:

| Artefato                                                                                                                                                                                                                                                                                |      Situação      | Spec Dona                  | Consumidores                                                                         |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------: | :------------------------- | :----------------------------------------------------------------------------------- |
| `app/app.vue`, `app/app.config.ts`, `app/error.vue`, `app/assets/css/main.css`                                                                                                                                                                                                          |      Adaptar       | `01-fundacao-responsiva`   | Todas (`03`–`11`)                                                                    |
| `app/layouts/default.vue`                                                                                                                                                                                                                                                               |      Adaptar       | `01-fundacao-responsiva`   | `06`, `07`, `08`, `09`, `10`                                                         |
| `app/components/layout/AppSidebar.vue`                                                                                                                                                                                                                                                  |      Adaptar       | `01-fundacao-responsiva`   | `06`, `07`, `08`, `09`, `10`                                                         |
| `app/components/layout/AppTopBar.vue`                                                                                                                                                                                                                                                   |      Adaptar       | `01-fundacao-responsiva`   | `06`, `07`, `08`, `09`, `10`                                                         |
| `app/components/layout/AppMobileTopBar.vue`                                                                                                                                                                                                                                             |      **Novo**      | `01-fundacao-responsiva`   | `06`, `07`, `08`, `09`, `10`                                                         |
| `app/components/layout/AppMobileBottomNav.vue`                                                                                                                                                                                                                                          |      **Novo**      | `01-fundacao-responsiva`   | `06`, `07`, `08`, `09`, `10`                                                         |
| `app/components/layout/AppResponsiveOverlay.vue`                                                                                                                                                                                                                                        |      **Novo**      | `01-fundacao-responsiva`   | `07`, `08`                                                                           |
| `app/components/ui/AppRoadDivider.vue`                                                                                                                                                                                                                                                  |       Reusar       | `01-fundacao-responsiva`   | `03`, `06`, `07`, `08`, `10`                                                         |
| `app/components/ui/AppUnitInput.vue`                                                                                                                                                                                                                                                    |      Adaptar       | `01-fundacao-responsiva`   | `06`, `07`, `08`                                                                     |
| `app/components/layout/TelemetrySyncBadge.vue`                                                                                                                                                                                                                                          |      Adaptar       | `02-offline-sincronizacao` | `01`, `06`, `09`                                                                     |
| `app/components/ui/ItemSyncBadge.vue`                                                                                                                                                                                                                                                   |      **Novo**      | `02-offline-sincronizacao` | `07`, `08`, `09`                                                                     |
| `useNetworkStatus.ts`, `useOfflineStorage.ts`, `useOfflineOutbox.ts`, `shared/schemas/sync.schema.ts`                                                                                                                                                                                   |      **Novo**      | `02-offline-sincronizacao` | `01`, `03`–`11`                                                                      |
| `app/composables/useTelemetrySync.ts`, `useAuthSession.ts`, `app/middleware/auth.global.ts`                                                                                                                                                                                             |      Adaptar       | `02-offline-sincronizacao` | `01`, `03`–`11`                                                                      |
| `app/layouts/auth.vue`                                                                                                                                                                                                                                                                  |      Adaptar       | `03-login`                 | `04`, `05`                                                                           |
| `TripFormModal.vue` + `TripFormBody.vue` (extraído), `TripDeleteModal.vue`, `TripOdometerBox.vue`, `TripTelematicsPreview.vue`, `TripsFilterBar.vue`, `TripsDataTable.vue`, `TripsMobileList.vue` (novo), `app/utils/trips.ts` (novo)                                                   | Adaptar / **Novo** | `07-viagens`               | `01` (`default.vue`), `08`, `10`, `11` (projeção vinculada)                          |
| `ExpenseFormModal.vue` + `ExpenseFormBody.vue` (extraído), `ExpensesCategoryBar.vue`, `ExpensesDataTable.vue`, `ExpensesMobileList.vue` (novo), `app/utils/expenses-offline.ts` (novo)                                                                                                  | Adaptar / **Novo** | `08-despesas`              | `01` (`default.vue`), `10` (CTAs Dashboard)                                          |
| `DriverProfileForm.vue`, `SecurityCredentialsForm.vue`, `TelemetryTargetsCard.vue`, `AccountingExportCard.vue`, `OfflineSyncCard.vue` (novo), `OfflineConflictPanel.vue` (extraído), `app/utils/offline-sync-display.ts` (novo)                                                         | Adaptar / **Novo** | `09-configuracoes`         | `02` (UI de conflitos/pendências), `01`/`07`/`08`/`10`/`11` (âncora `#offline-sync`) |
| `HeroCostCard.vue`, `SecondaryStatsGrid.vue`, `CostTrendSvgChart.vue`, `RecentSectionCard.vue`, `RecentTripsTableCard.vue`, `RecentExpensesTableCard.vue`, `DashboardMobileQuickActions.vue` (novo), `app/utils/dashboard-chart.ts` (extraído), `app/utils/dashboard-offline.ts` (novo) | Adaptar / **Novo** | `10-painel-principal`      | `11` (`usePrintReport` offline)                                                      |
| `app/layouts/print.vue`, `app/pages/reports/print.vue` + `PrintReportHeader.vue`, `PrintReportSummary.vue`, `PrintTripsTable.vue`, `PrintExpensesTable.vue` (extraídos)                                                                                                                 | Adaptar / Extrair  | `11-relatorio-impressao`   | `09` (`AccountingExportCard`)                                                        |

---

## 7. Decisões Transversais Consolidados

1. **Biometria removida integralmente:** O sistema é web; toda UX biométrica do protótipo (`renderBiometrics`, botão no login, toggle em configurações) e o aviso obsoleto `settings-biometric-note` em `SecurityCredentialsForm.vue` são removidos/descartados. Em `/login`, a entrada padrão é exclusivamente E-mail + Senha (com sessão persistente online/offline).
2. **Modais → Bottom Sheets no mobile (`< md`) sem novas rotas:** Criação e edição de Viagens (`07`) e Despesas (`08`) mantêm o acionamento por `useGlobalModals`, renderizando `UDrawer` (`direction="bottom"`) em `< md` e `UModal` em `>= md` via `AppResponsiveOverlay.vue`.
3. **Dashboard mobile enxuto (`< md`):** Exibe Header + Seletor Mensal + `HeroCostCard` + `SecondaryStatsGrid` + `DashboardMobileQuickActions` (`+ Lançar Viagem` / `+ Lançar Despesa`). Gráfico SVG de 6 meses e tabelas recentes permanecem visíveis de `md` em diante.
4. **Schemas de domínio preservados:** Contratos de `shared/schemas/` continuam fonte única de verdade sem inclusão de novos campos de negócio do protótipo.
5. **Outbox offline restrita a Viagens e Despesas:** Apenas CRUD de Viagens e Despesas funciona sem rede com sincronização automática. Configurações (`/settings`) exibe dados em cache como **somente leitura** offline (formulários desabilitados) e oferece o card `OfflineSyncCard.vue` para gerir fila e conflitos.
6. **Idempotência e Conflitos:** `clientId` (UUID v4 por registro novo + índice único `(driver_id, client_id)`) garante zero duplicidade; `expectedUpdatedAt` opcional em `PUT`/`DELETE` gera `409 Conflict` para revisão manual (_"Sobrescrever com minha versão"_ vs. _"Manter versão do servidor"_).
7. **Stack offline minimalista (§7):** `@vite-pwa/nuxt` (MIT) + `idb` (ISC) + composable nativo de rede/visibilidade (`useNetworkStatus.ts`), sem `@vueuse/nuxt`.

---

## 8. Glossário Canônico

### Breakpoints (Tailwind CSS v4 — mobile-first)

- **`base` (`320px–639px`):** Smartphone retrato (protótipo `390×844`, suportando mínimo `320px` sem overflow horizontal; micro-ajustes em grids densos via `min-[380px]`/`min-[400px]`, conforme `01-fundacao-responsiva`).
- **`sm` (`>= 640px`):** Smartphone grande / paisagem.
- **`md` (`>= 768px`):** Tablet retrato — alterna `UDrawer` → `UModal`, Cards Mobile → DataTables e libera Gráfico SVG + Tabelas Recentes no Dashboard.
- **`lg` (`>= 1024px`):** Desktop — alterna `AppMobileTopBar` + `AppMobileBottomNav` → `AppSidebar` (`w-64`) + `AppTopBar`.
- **`xl` (`>= 1280px`):** Desktop amplo (grids densos como `xl:grid-cols-7` em `/design-system`).

### Tokens Night Highway (`app/assets/css/main.css`)

- **Superfícies:** `asphalt-bg` (`#141416`), `asphalt-surface` (`#1d1d20`), `asphalt-elevated` (`#242428` — elevação do protótipo via `01`), `asphalt-surface-light` (`#252529`), `asphalt-border` (`#2d2d30`), `asphalt-border-light` (`#3f3f46`).
- **Acento & Domínio:** `amber-default` (`#ffb400` — navegação ativa, viagens, foco primário), `expense-blue` (`#7aa8ff` — despesas/ledger), `highway-fg` (`#f3f4f6`), `highway-muted` (`#9ca3af`), `highway-muted-dark` (`#6b7280`), `highway-green` (`#22c55e`), `highway-red` (`#ef4444`).
- **Sombras & Elevação:** `--shadow-amber-glow`, `--shadow-blue-glow`, `--shadow-instrument` (`01-fundacao-responsiva`).
- **Fontes:** `font-display` (`Oswald`), `font-body` / `font-sans` (`Inter`), `font-mono` (`JetBrains Mono`).
- **Utilitários `@utility`:** `road-divider`, `road-divider-subtle`, `radar-pulse`, `pt-safe`, `pb-safe` (`01-fundacao-responsiva`).

### Estados da Fila de Saída (Outbox)

- **`pendente`:** Mutação validada por Zod e persistida em IndexedDB aguardando rede ou ciclo de envio.
- **`sincronizando`:** Envio HTTP em curso para `/api/trips` ou `/api/expenses`.
- **`sincronizado`:** Confirmada pelo servidor (mantida brevemente para histórico/telemetria antes da limpeza por retenção).
- **`erro`:** Falha transitória (`5xx`/rede após backoff) ou definitiva (`400`/`404` não-conflito) exigindo atenção/reenvio manual.
- **`conflito`:** Servidor retornou `409 Conflict` porque `expectedUpdatedAt` divergiu do `updatedAt` atual no banco (ou registro foi alterado externamente), aguardando decisão manual do motorista em `OfflineSyncCard.vue`.

---

## 9. Sugestões Futuras (Fora do Escopo Atual)

Funcionalidades presentes apenas em `estrada-plus-prototype.html` e deliberadamente deixadas **fora** desta entrega para não expandir schemas nem inventar escopo:

1. **Cadastro público (`Criar Conta`) e login por CPF** (`L560–569`).
2. **Anexo fotográfico real de cupom fiscal** (`L999–1006`, upload/câmera/blob).
3. **Datas de Saída e Chegada separadas na viagem** (`L1241–1250`, substituindo `tripDate` único) e conversão de carga para `kg`.
4. **Modo "Sol Forte" manual (`.sunlight-mode`)** em Configurações (`L1335–1341`, filtro CSS de alto contraste diurno).
5. **Reconstrução do botão "Despesas" e navegação por swipe lateral** no mobile.
