# 05 — Especificação de Tela: Redefinição de Senha (`/reset-password`)

> **Dona de:** `app/pages/reset-password.vue`
> **Consumidora de:** `app/layouts/auth.vue` (spec dona: [`03-login.md`](./03-login.md)), `AppRoadDivider.vue` (`01-fundacao-responsiva`), `useNetworkStatus.ts` e `useAuthSession.ts` (`02-offline-sincronizacao`)
> **Base Normativa:** [`CONSTITUTION.md`](../../.agents/CONSTITUTION.md) · [`00-overview.md`](./00-overview.md) · [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md) · [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) · [`raw_specs/03-autenticacao.md`](../raw_specs/03-autenticacao.md)

---

## 1. Visão Geral (Tela do Protótipo × Página Nuxt)

- **Correspondência no protótipo (`estrada-plus-prototype.html`):** **Não possui tela correspondente.** Conforme comprovado na leitura integral de [`00-overview.md`](./00-overview.md) (§3.1 e §4), o protótipo mobile contempla apenas `2. Login / Criar Conta` (`L542–601`) e `3. Desbloqueio Biométrico` (`L603–648`) no domínio de acesso, sem tela de redefinição via Magic Link.
- **Página Nuxt correspondente:** `app/pages/reset-password.vue` (`147` linhas atuais), rota pública listada em `PUBLIC_AUTH_ROUTES` de `app/middleware/auth.global.ts`.
- **Papel no fluxo:** Destino do Magic Link enviado por e-mail (`/reset-password?token=<64-hex>`), com validade de **30 minutos** e **uso único** (`server/services/auth.service.ts` + `password_reset_tokens`), permitindo cadastrar nova senha (`8–128` caracteres) via `POST /api/auth/reset-password` e redirecionando em seguida para `/login?reset=success`.
- **Alinhamento visual e ergonômico:** Apesar de ausente no HTML do protótipo, adota os mesmos tokens Night Highway (`asphalt-bg`, `asphalt-surface`, `amber-default`, `highway-muted`, fontes `Oswald`, `Inter` e `JetBrains Mono`) e o padrão de ergonomia de cabine consolidado em [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md) (§5) e herdado do layout `auth.vue` (`03-login.md`).

---

## 2. Estado Atual × Alvo (Tabela de Gaps)

| Elemento / Módulo                                                                                  | Estado Atual                                                                                                                | Estado Alvo                                                                                                                                                        |    Classificação    |
| :------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-----------------: |
| **`app/pages/reset-password.vue`**                                                                 | Estrutura Night Highway funcional, `UForm` com `resetPasswordSchema`, `hasMissingToken` e 7 `data-testid` preservados.      | Manter estrutura e `data-testid`, incorporar guarda `!isOnline` + `reset-offline-alert` e aplicar classes responsivas de ergonomia mobile (`<= 250` linhas).       |     **Adaptar**     |
| **Inputs `password` e `confirmPassword`** (`reset-password-input`, `reset-confirm-password-input`) | `<UInput size="lg" class="w-full" />` sem `:ui="{ base }"` explícito (`~38px` altura e `md:text-sm` do tema padrão).        | `:ui="{ base: 'min-h-12 text-base sm:text-sm' }"` e `enterkeyhint="next"` / `"done"`, garantindo `48px` de altura tátil e `>= 16px` no smartphone (anti-zoom iOS). |     **Adaptar**     |
| **Botão CTA** (`reset-submit-btn`)                                                                 | `<UButton block size="lg" :disabled="hasMissingToken" />` sem altura mínima responsiva de cabine.                           | `h-14 text-base sm:h-11 sm:text-sm` (`56px` mobile / `44px` `>= sm`) e `:disabled="hasMissingToken                                                                 |                     | !isOnline"`. | **Adaptar** |
| **Link `request-new-link`**                                                                        | `<NuxtLink>` inline com `text-xs` (`~16px` de altura clicável).                                                             | `inline-flex min-h-11 items-center justify-center rounded px-3` (`>= 44px` de alvo de toque) com anel `focus-visible`.                                             |     **Adaptar**     |
| **Tratamento Offline (`!isOnline`)**                                                               | Não verifica rede; submit offline dispara `$fetch` falhando com erro genérico sugerindo pedir novo link.                    | Exibir `UAlert` `warning` (`reset-offline-alert`), desabilitar submit sem perder `?token=`, jamais enfileirar senha/token na outbox (`§8`).                        |     **Adaptar**     |
| **Token malformado (`< 32` chars)**                                                                | Campo `token` é oculto; erro Zod em `token` pode ficar sem `UFormField` visível se URL vier truncada.                       | Capturar erro de `token` no evento `@error` do `UForm` e exibi-lo em `reset-error-alert`, preservando `hasMissingToken` (`length === 0`).                          |     **Adaptar**     |
| **`app/layouts/auth.vue`**                                                                         | `min-h-screen`, `px-4 py-10`, card `max-w-md` com `AppRoadDivider`.                                                         | Consumir evolução da spec dona `03-login.md` (`min-h-dvh`, `pt-safe pb-safe`, padding mobile ajustado).                                                            | **Consumir (`03`)** |
| **`useNetworkStatus.ts` / `useAuthSession.ts`**                                                    | `useAuthSession.ts` já expõe `confirmPasswordReset` e `extractAuthErrorMessage`; sem detecção singleton de rede.            | Consumir `useNetworkStatus()` SSR-safe e fallback de sessão offline em `auth.global.ts` definidos na spec `02`.                                                    | **Consumir (`02`)** |
| **`shared/schemas/auth.schema.ts` e `server/api/auth/reset-password.post.ts`**                     | `resetPasswordSchema` validado no cliente (`UForm`) e servidor (`readValidatedBody`), retorno `{ success: true, message }`. | Preservados integralmente sem novos campos ou alterações de contrato.                                                                                              |    **Já existe**    |

---

## 3. Comportamento por Breakpoint (`base`, `sm`, `md`, `lg`, `xl`)

| Breakpoint | Largura       | Comportamento da Tela `/reset-password`                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| :--------- | :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`base`** | `320px–639px` | Coluna única ocupando 100% da largura útil dentro do card de `auth.vue` (`px-4` externo, `p-6` interno). Espaçamento vertical compacto (`space-y-4`) e `h1` em `text-xl` (`20px`) para evitar quebras excessivas em `320px`. Inputs com `min-h-12` (`48px`) e `text-base` (`16px`), CTA `h-14` (`56px`) e link `request-new-link` com `min-h-11` (`44px`). Fluxo vertical rola naturalmente em `min-h-dvh` quando o teclado virtual sobe em smartphones ou orientação paisagem (`max-h-[500px]`). |
| **`sm`**   | `>= 640px`    | Espaçamento `sm:space-y-5`, título `h1` retorna a `sm:text-2xl` (`24px`), fonte dos inputs ajusta para `sm:text-sm` (`14px`) mantendo `min-h-12`, CTA ajusta para `sm:h-11 sm:text-sm` (`44px`), e o card herdado de `auth.vue` expande para `sm:p-8` (`03-login.md`).                                                                                                                                                                                                                            |
| **`md`**   | `>= 768px`    | Mantém formulário vertical em coluna única dentro do card `max-w-md` (`448px`), centrado na viewport; sem divisão em 2 colunas para não comprimir rótulos e mensagens de erro de senha.                                                                                                                                                                                                                                                                                                           |
| **`lg`**   | `>= 1024px`   | Layout desktop centralizado idêntico ao atual (`auth-layout`), sem `AppSidebar` ou `AppTopBar` (layout `auth`), preservando rigorosamente todos os `data-testid` e fluxos E2E desktop.                                                                                                                                                                                                                                                                                                            |
| **`xl`**   | `>= 1280px`   | Idêntico ao `lg`: card limitado a `max-w-md` centralizado vertical e horizontalmente sobre `asphalt-bg`, mantendo leitura confortável e zero regressão visual.                                                                                                                                                                                                                                                                                                                                    |

---

## 4. Componentes

> **Regra do dono único:** `05-reset-password.md` especifica apenas `app/pages/reset-password.vue`. Componentes/layouts de outras specs são apenas referenciados.

### 4.1 `app/pages/reset-password.vue` _(Dona: esta spec)_

- **Responsabilidade:** Extrair `?token=` de `route.query.token`, controlar os estados `hasMissingToken`, `!isOnline`, `isSubmitting` e `errorMessage`, validar `password` e `confirmPassword` via `resetPasswordSchema` no `UForm`, acionar `useAuthSession().confirmPasswordReset(event.data)` e redirecionar para `/login?reset=success` com `{ replace: true }`.
- **Props / Emits:** Não possui (`definePageMeta({ layout: 'auth' })`).
- **Mudanças ergonômicas e offline sem quebrar o desktop:**

```vue
<!-- Trecho ilustrativo de adaptações em app/pages/reset-password.vue -->
<UAlert
  v-if="!isOnline"
  color="warning"
  variant="subtle"
  icon="i-lucide-wifi-off"
  data-testid="reset-offline-alert"
  title="Sem conexão com a internet"
  description="A redefinição de senha exige conexão ativa para validar o link de recuperação."
/>

<UInput
  v-model="formState.password"
  type="password"
  autocomplete="new-password"
  enterkeyhint="next"
  size="lg"
  :ui="{ base: 'min-h-12 text-base sm:text-sm' }"
  class="w-full"
  :disabled="hasMissingToken"
  data-testid="reset-password-input"
/>

<UButton
  type="submit"
  block
  size="lg"
  color="primary"
  :loading="isSubmitting"
  :disabled="hasMissingToken || !isOnline"
  label="Redefinir Senha"
  data-testid="reset-submit-btn"
  class="h-14 font-display text-base font-semibold tracking-wider uppercase sm:h-11 sm:text-sm"
/>

<NuxtLink
  to="/forgot-password"
  data-testid="request-new-link"
  class="inline-flex min-h-11 items-center justify-center rounded px-3 font-mono text-xs text-highway-muted underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
>
  Solicitar novo link de recuperação
</NuxtLink>
```

- **Preservação do desktop (`>= md` / `>= lg`):**
  - Mantém inalterados os 7 `data-testid` atuais (`screen-reset-password`, `reset-missing-token-alert`, `reset-error-alert`, `reset-password-input`, `reset-confirm-password-input`, `reset-submit-btn`, `request-new-link`).
  - `useNetworkStatus().isOnline` inicia como `true` no SSR e antes do `onMounted`, garantindo zero divergência de hidratação e compatibilidade total com `test/nuxt/auth-pages.spec.ts` e `test/e2e/auth.spec.ts`.
  - Mantém tamanho estimado em `~170` linhas (`<= 250` linhas conforme §4.1 da Constituição).

### 4.2 Artefatos Consumidos _(Donos em outras specs)_

| Artefato                        | Spec Dona                                                      | Papel no Consumo em `/reset-password`                                                                                              |
| :------------------------------ | :------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| `app/layouts/auth.vue`          | [`03-login.md`](./03-login.md)                                 | Fornece `auth-layout`, logotipo `ESTRADA+`, card Night Highway com `AppRoadDivider`, `min-h-dvh` e safe areas (`pt-safe pb-safe`). |
| `app/app.config.ts`             | [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md)     | Registra cor semântica `warning: 'amber'` usada pelo `UAlert` `reset-offline-alert`.                                               |
| `useNetworkStatus.ts`           | [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) | Expõe `isOnline` reativo (singleton SSR-safe) sem criar novos listeners/timers na página.                                          |
| `useAuthSession.ts`             | [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) | Fornece `confirmPasswordReset` (`POST /api/auth/reset-password`) e `extractAuthErrorMessage`.                                      |
| `app/middleware/auth.global.ts` | [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) | Mantém `/reset-password` em `PUBLIC_AUTH_ROUTES`, inclusive em fallback de sessão offline.                                         |

---

## 5. Estados

| Estado                                                   | Condição                                                         | Comportamento na Interface                                                                                                                                                                                                                                                                                                                                                                                                                                |
| :------------------------------------------------------- | :--------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vazio (Inicial com token)**                            | `queryToken.length > 0`, `isOnline === true`, campos em branco   | Campos `password` e `confirmPassword` vazios e habilitados; `reset-submit-btn` habilitado; nenhum alerta visível.                                                                                                                                                                                                                                                                                                                                         |
| **Vazio (Token ausente — `hasMissingToken`)**            | `queryToken.length === 0` (`route.query.token` ausente ou vazio) | Exibe `UAlert` `error` (`data-testid="reset-missing-token-alert"`): _"Link de recuperação ausente ou inválido"_; desabilita os dois `UInput` e `reset-submit-btn`; destaca acesso a `request-new-link`.                                                                                                                                                                                                                                                   |
| **Loading**                                              | `isSubmitting === true` durante chamada a `confirmPasswordReset` | `reset-submit-btn` exibe spinner (`:loading="isSubmitting"`) e bloqueia duplo clique enquanto aguarda resposta de `POST /api/auth/reset-password`, evitando invalidar o token em chamadas concorrentes.                                                                                                                                                                                                                                                   |
| **Erro (Validação Zod / Token malformado / HTTP `400`)** | Falha local no `resetPasswordSchema` ou erro `400` da API        | Erros de `password`/`confirmPassword` renderizam inline nos respectivos `UFormField` (ex.: _"As senhas informadas não coincidem."_). Erro no campo oculto `token` (`< 32` chars via `@error`) ou retorno `400` da API (token inválido, expirado ou já usado) preenche `errorMessage` e exibe `reset-error-alert`. Se `!isOnline.value` ocorrer no `catch` por queda de rede em trânsito, exibe mensagem orientando reconexão em vez de sugerir novo link. |
| **Offline**                                              | `!isOnline` (`navigator.onLine === false` ou evento `offline`)   | Exibe `UAlert` `warning` (`data-testid="reset-offline-alert"`) informando que a operação exige conexão ativa; desabilita `reset-submit-btn` (`:disabled="hasMissingToken                                                                                                                                                                                                                                                                                  |     | !isOnline"`); `handleSubmit`retorna imediatamente sem disparar`$fetch`nem enfileirar localmente. Ao reconectar, o alerta desaparece preservando`?token=`. |
| **Pendente de Sincronização**                            | —                                                                | **Não aplicável (`N/A`).** Por segurança (`§8`), redefinições de senha jamais entram na `outbox` local; não há estado `pendente` nem `ItemSyncBadge`.                                                                                                                                                                                                                                                                                                     |
| **Conflito (`409`)**                                     | —                                                                | **Não aplicável (`N/A`).** Tokens de recuperação são de uso único e validação síncrona no servidor; token já consumido ou substituído retorna `400 Bad Request` (`INVALID_RESET_TOKEN_MESSAGE`), tratado como **Erro**.                                                                                                                                                                                                                                   |

---

## 6. Formulários e Offline

- **Campos e validação (`shared/schemas/auth.schema.ts` → `resetPasswordSchema`):**
  - `token`: `string` trimada com mínimo de `32` caracteres (`queryToken` extraído da query `?token=`).
  - `password`: `string` entre `8` e `128` caracteres (`type="password"`, `autocomplete="new-password"`).
  - `confirmPassword`: `string` obrigatória, validada por `.refine((data) => data.password === data.confirmPassword)` com mensagem `"As senhas informadas não coincidem."`.
  - Mesmo schema compartilhado entre `<UForm :schema="resetPasswordSchema">` no cliente e `readValidatedBody(event, resetPasswordSchema.parse)` em `server/api/auth/reset-password.post.ts` (zero `z.object(` fora de `shared/schemas/`).
- **Regra estrita de Offline (`§8` da Constituição + `02-offline-sincronizacao.md`):**
  - **Proibição de fila offline:** `POST /api/auth/reset-password` executa verificação criptográfica (`hashTokenSha256`), checagem de validade (`used_at IS NULL`, `expires_at > now`) e hashing `scrypt` + salt exclusivamente no servidor. Logo, a tela **opera com bloqueio informativo de envio offline** e **nunca** grava na `outbox` (`useOfflineOutbox`), `readCache` ou `sessionSnapshot`.
  - **Sigilo local:** O token bruto da query string (`?token=...`), `password` e `confirmPassword` não devem ser persistidos em IndexedDB, `localStorage`, `sessionStorage` nem incluídos em mensagens de erro/telemetria.
  - **Política PWA / Service Worker (`02-offline-sincronizacao.md` §1.2):** O endpoint `/api/auth/reset-password` usa estratégia `NetworkOnly` no Workbox; a rota `/reset-password` já aberta mantém o formulário visível caso a conexão oscile na rodovia, permitindo concluir a redefinição assim que o sinal retornar (se o token de 30 minutos ainda estiver vigente).
  - **Pós-sucesso:** Limpa fluxo local navegando com `{ replace: true }` para `/login?reset=success` (removendo `?token=` da barra de endereço no histórico de navegação).

---

## 7. Biometria

- **Ocorrências no protótipo:** Nenhuma para `/reset-password` (tela inexistente em `estrada-plus-prototype.html`; UX biométrica aparece apenas em `renderLogin` [`L593–596`], `renderBiometrics` [`L603–648`] e `renderSettings` [`L1323–1333`]).
- **Ocorrências no código atual:** Nenhuma em `app/pages/reset-password.vue`, `app/layouts/auth.vue` ou `shared/schemas/auth.schema.ts`.
- **Decisão adotada:** Confirmada a **remoção/ausência integral** de qualquer fluxo biométrico (WebAuthn, FaceID, impressão digital ou aviso de biometria), alinhada a [`00-overview.md`](./00-overview.md) §7 e [`03-login.md`](./03-login.md).

---

## 8. Acessibilidade e Desempenho

- **Alvos de toque (`>= 44×44 px`):**
  - Inputs `reset-password-input` e `reset-confirm-password-input`: `min-h-12` (`48px`).
  - Botão `reset-submit-btn`: `h-14` (`56px`) em `< sm` e `sm:h-11` (`44px`) em `>= sm`.
  - Link `request-new-link`: `inline-flex min-h-11 items-center justify-center px-3` (`>= 44px` de altura clicável).
- **Prevenção de auto-zoom iOS Safari:**
  - `text-base sm:text-sm` aplicado diretamente no slot `base` de ambos os `UInput` (`16px` em `< 640px`, preservando `14px` em `>= sm`).
- **Semântica, teclado e foco (`vuejs-accessibility`):**
  - `<h1>` único (`Redefinir Senha`), labels obrigatórios via `<UFormField label="..." name="..." required>`, `autocomplete="new-password"` para preenchimento seguro de gerenciadores de senha móveis e `enterkeyhint="next"` / `enterkeyhint="done"`.
  - Ordem lógica de tabulação (`password` → `confirmPassword` → `reset-submit-btn` → `request-new-link`), com anel explícito `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default` no link e foco nativo do tema Night Highway nos componentes `@nuxt/ui`.
  - Alertas (`reset-missing-token-alert`, `reset-offline-alert`, `reset-error-alert`) comunicam estado por texto e ícone sem depender apenas de cor.
- **Contraste:** Texto `white` / `highway-fg` (`#f3f4f6`) sobre `asphalt-surface` (`#1d1d20`) > 12:1; `highway-muted` (`#9ca3af`) sobre `#1d1d20` > 6.4:1; CTA primário `#141416` sobre `amber-default` (`#ffb400`) > 9.5:1 (acima de WCAG AA 4.5:1).
- **Desempenho:** Página leve sem imagens raster, gráficos ou listas longas; utiliza apenas ícones `lucide` bundlados (`i-lucide-lock`, `i-lucide-shield-check`, `i-lucide-wifi-off`) e lê estado de rede do singleton `useNetworkStatus` sem criar timers adicionais.

---

## 9. Estratégia de Testes

### 9.1 Integração Nuxt (`test/nuxt/auth-pages.spec.ts` — `happy-dom`)

- **Preservar cobertura existente:** `hasMissingToken` exibindo `reset-missing-token-alert` e desabilitando campos, erro de senhas divergentes (`resetPasswordSchema`), erro `400` exibindo `reset-error-alert` e sucesso limpando erro e redirecionando.
- **Novos casos obrigatórios:**
  1. Quando `!isOnline`, renderiza `reset-offline-alert`, desabilita `reset-submit-btn` e garante que o submit **não** chama `/api/auth/reset-password` nem cria itens no IndexedDB (`outbox`).
  2. Quando `isOnline` retorna para `true`, `reset-offline-alert` é removido e o formulário volta a permitir envio.
  3. Query `?token=token-curto` (`< 32` chars) exibe erro de validação em `reset-error-alert` sem disparar requisição à API.
  4. Verifica presença das classes ergonômicas (`min-h-12`, `text-base sm:text-sm`, `h-14 sm:h-11`, `min-h-11`).

### 9.2 E2E Playwright (`test/e2e/auth.spec.ts`)

- **Viewport Desktop (`1280×800`):** Preservar na íntegra o teste existente de solicitação de Magic Link → `/reset-password?token=...` → divergência → sucesso (`/login?reset=success`) → novo login → erro `400` ao reutilizar o mesmo token.
- **Viewports Mobile (`390×844` e verificação de largura mínima `320×568`):**
  1. Executar o fluxo completo de redefinição em `390×844` validando `scrollWidth <= clientWidth` (zero overflow horizontal) em `320×568` e `390×844`.
  2. Validar via `boundingBox()` e `getComputedStyle`: inputs `>= 48px` e `fontSize >= 16px`, `reset-submit-btn` `>= 56px`, `request-new-link` `>= 44px` de altura.
  3. **Cenário Offline/Sync (`context.setOffline(true)` → `setOffline(false)`):** abrir `/reset-password?token=<token-valido>`, ativar `setOffline(true)`, confirmar exibição de `reset-offline-alert`, `reset-submit-btn` desabilitado e ausência de chamadas `POST /api/auth/reset-password` ou registros na `outbox`; restaurar `setOffline(false)`, submeter as senhas válidas e confirmar redirecionamento para `/login?reset=success`.

### 9.3 Verificações Visuais

- Conferir captura/inspeção em `320×568`, `390×844`, `768×1024` e `1280×800` nos estados: normal, `hasMissingToken`, `!isOnline` e `errorMessage` simultâneo, garantindo que o card do `auth.vue` não sofre clipping nem esconde `request-new-link`.

---

## 10. Gates da CONSTITUTION Aplicáveis (G1–G14)

| Gate                                    | Verificação Aplicável à Rota `/reset-password`                                                                                                                         |
| :-------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **G1** (`format:check`)                 | Formatação Prettier e ordenação de classes Tailwind v4 em `app/pages/reset-password.vue` e arquivos de teste.                                                          |
| **G2** (`lint`)                         | `eslint . --max-warnings 0`: validação `better-tailwindcss`, `vuejs-accessibility`, `NO_ZOD_OBJECT_OUTSIDE_SCHEMAS_RULE`, sem `console.log`/`any`.                     |
| **G3** (`typecheck`)                    | `vue-tsc` `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`.                                                                        |
| **G4** (Complexidade/Tamanho)           | `reset-password.vue <= 250` linhas; `handleSubmit` e helpers `<= 50` linhas, complexidade ciclomática `<= 10`.                                                         |
| **G5** (`dup:check`)                    | `jscpd <= 3%` (sem duplicar helpers já existentes em `useAuthSession.ts` ou `useNetworkStatus.ts`).                                                                    |
| **G6** (`unused:check`)                 | `knip` sem símbolos ou dependências não utilizadas.                                                                                                                    |
| **G7 & G8** (`deps:check`, `test:arch`) | Página não importa `server/**`, `drizzle-orm` ou `z.object(`; `server/api/auth/reset-password.post.ts` valida com `#shared/schemas/auth.schema`.                       |
| **G9** (`test:coverage`)                | Cobertura `>= 90%` em código novo/alterado e manutenção `>= 90%` em `shared/schemas/auth.schema.ts` e `server/services/auth.service.ts`.                               |
| **G10** (`build`)                       | Build de produção Nuxt 4 + `@vite-pwa/nuxt` sem erros.                                                                                                                 |
| **G11** (`audit:check`)                 | Zero vulnerabilidades `high`/`critical` (sem novas dependências nesta spec).                                                                                           |
| **G12** (`secrets:check`)               | `secretlint` limpo — nenhum token/senha real nos testes ou exemplos (usar `randomBytes` ou literais sintéticos seguros nos testes).                                    |
| **G13** (`test:e2e`)                    | `test/e2e/auth.spec.ts` passando em desktop (`1280×800`) e mobile (`390×844`), incluindo cenário offline.                                                              |
| **G14** (`test:load:smoke`)             | Não aplicável a esta spec isolada caso não haja alteração em endpoints/middleware de servidor (executado sob demanda se `auth.global.ts` for alterado pela spec `02`). |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### Critérios de Aceite

- [ ] `app/pages/reset-password.vue` preserva os 7 `data-testid` atuais e mantém 100% da aparência e comportamento no desktop (`>= 768px` / `>= 1024px`).
- [ ] Inputs `password` e `confirmPassword` possuem `min-h-12` (`48px`) e `text-base sm:text-sm` (`16px` no smartphone, prevenindo zoom automático no iOS Safari).
- [ ] CTA `reset-submit-btn` aplica `h-14` (`56px`) em `< sm` e `sm:h-11` (`44px`) em `>= sm`; link `request-new-link` aplica `min-h-11` (`44px`).
- [ ] Quando `!isOnline`, a tela exibe `reset-offline-alert`, desabilita `reset-submit-btn`, impede submissão e jamais grava `token`, `password` ou `confirmPassword` na outbox ou cache local.
- [ ] Quando `?token=` está ausente/vazio (`hasMissingToken`), exibe `reset-missing-token-alert`, desabilita inputs e botão de envio e mantém `request-new-link` operante.
- [ ] Token malformado (`< 32` chars) ou rejeitado pelo servidor (`400`) exibe mensagem clara em `pt-BR` sem vazar token na UI.
- [ ] Zero overflow horizontal (`scrollWidth <= clientWidth`) em `320px`, `390px`, `768px`, `1024px` e `1280px`.
- [ ] Nenhuma referência ou componente biométrico presente na rota.
- [ ] `npm run quality` (`G1–G13`) aprovado na versão final do código.

### Dependências de Outras Specs

- [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md): `min-h-dvh`, registro da cor `warning: 'amber'` em `app/app.config.ts` e metas anti-detecção iOS.
- [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md): `useNetworkStatus.ts`, regra `NetworkOnly` em `/api/auth/*` e preservação de acesso público offline em `auth.global.ts`.
- [`03-login.md`](./03-login.md): evolução responsiva de `app/layouts/auth.vue` e destino pós-redefinição (`/login?reset=success`).
- [`04-forgot-password.md`](./04-forgot-password.md): destino do link `request-new-link` (`/forgot-password`) para emissão de novo Magic Link.

### Pontos em Aberto

1. Confirmar com [`04-forgot-password.md`](./04-forgot-password.md) a ordem visual de empilhamento caso `hasMissingToken` e `!isOnline` ocorram simultaneamente (exibir ambos os alertas compactos ou priorizar apenas o mais acionável em `320×568`).
2. Confirmar durante a integração do `@vite-pwa/nuxt` (`02`) a resposta offline exibida pelo navegador caso o motorista clique no Magic Link no aplicativo de e-mail já completamente sem rede e sem cache prévio da rota `/reset-password`.

---

## 12. Sugestões Futuras / Fora de Escopo

- Como `/reset-password` **não existe** em `estrada-plus-prototype.html`, não há itens visuais exclusivos do protótipo a postergar especificamente para esta tela; as exclusões transversais do fluxo de autenticação do protótipo (ex.: cadastro público _"Criar Conta"_ e login por CPF em `L560–569`) permanecem fora de escopo conforme [`00-overview.md`](./00-overview.md) §9.
- Controles adicionais ausentes tanto do protótipo quanto da implementação atual (ex.: botão de alternar visibilidade da senha _"mostrar/ocultar"_ ou indicador visual de força da senha) não integram esta entrega, mantendo escopo mínimo e aderência estrita a `resetPasswordSchema`.
