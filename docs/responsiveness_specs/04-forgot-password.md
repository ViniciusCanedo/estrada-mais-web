# 04 — Especificação de Tela: Recuperar Senha (`/forgot-password`)

> **Dona de:** `app/pages/forgot-password.vue`
> **Consome:** `app/layouts/auth.vue` _(dona: [`03-login.md`](./03-login.md))_, `app/components/ui/AppRoadDivider.vue` _(dona: [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md))_, `useNetworkStatus.ts`, `useAuthSession.ts` e `app/middleware/auth.global.ts` _(dona: [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md))_
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) — **sem tela correspondente** (existe apenas o link `Esqueceu a senha?` na `L575` dentro da Tela 2 `renderLogin`, `L542–601`)
> **Referência Funcional e Atual:** [docs/raw_specs/03-autenticacao.md](../raw_specs/03-autenticacao.md) · [app/pages/forgot-password.vue](../../app/pages/forgot-password.vue) (`116` linhas) · [shared/schemas/auth.schema.ts](../../shared/schemas/auth.schema.ts)

---

## 1. Visão Geral

A rota pública `/forgot-password` ([app/pages/forgot-password.vue](../../app/pages/forgot-password.vue), `116` linhas) **não possui tela correspondente em [estrada-plus-prototype.html](../../estrada-plus-prototype.html)**. No protótipo mobile, a recuperação de acesso aparece exclusivamente como o link `<a href="#" ...>Esqueceu a senha?</a>` na **`L575`** (dentro da Tela 2 `renderLogin`, `L542–601`).

A tela foi especificada originalmente em [docs/raw_specs/03-autenticacao.md](../raw_specs/03-autenticacao.md) (§1, §2.1 `RN-AUTH-04`/`RN-AUTH-05`, §4, §5 e §7.1) para permitir que o motorista solicite um **Magic Link** de uso único (`POST /api/auth/forgot-password`), com token criptográfico armazenado via hash SHA-256 e expiração de 30 minutos para redefinição posterior em `/reset-password?token=...`.

No plano de responsividade e suporte offline-first:

- `app/pages/forgot-password.vue` atua como **consumidora** de `app/layouts/auth.vue` (cuja spec dona é [`03-login.md`](./03-login.md)), recebendo o shell Night Highway centrado (`auth-layout`, logotipo `ESTRADA+`, card com borda âmbar e `AppRoadDivider`) e herdando as adaptações globais de `min-h-dvh`, safe areas e espaçamento mobile definidas na spec `03`.
- Como o envio do link de recuperação depende obrigatoriamente de geração de token no SQLite e disparo SMTP no servidor, **a operação exige rede ativa**: quando `!isOnline`, a tela exibe um banner informativo e **desabilita o envio sem gravar nada na outbox do IndexedDB**.
- Localmente, `forgot-password.vue` recebe ajustes de ergonomia mobile (`text-base sm:text-sm` + `min-h-12` no input, CTA `"Enviar Link de Recuperação"` com `h-14 sm:h-11` e quebra segura em `320px`, link de retorno `back-to-login-link` com `min-h-11`) mantendo 100% dos `data-testid` atuais e zero regressão em desktop.

---

## 2. Estado Atual × Alvo

| Elemento / Artefato                                          |     Situação     |       Ação       | Descrição do Gap Atual e Alvo                                                                                                                                                                                                              |
| :----------------------------------------------------------- | :--------------: | :--------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/layouts/auth.vue` (`43` linhas)                         |    Consumido     | Referenciar `03` | Dona é `03-login.md`; fornece `data-testid="auth-layout"`, `max-w-md` e `<main>` com borda âmbar.                                                                                                                                          |
| Cabeçalho local (`RECUPERAÇÃO DE ACESSO`, `<h1>`, descrição) |      Existe      |   **Adaptar**    | `<h1>` atual usa `text-2xl` fixo; ajustar para `text-xl sm:text-2xl leading-tight` visando conforto em `320px` sem alterar `>= sm`.                                                                                                        |
| Banner offline (`forgot-offline-alert`)                      |     Ausente      |    **Criar**     | Adicionar `<UAlert data-testid="forgot-offline-alert">` reativo a `!isOnline` informando que a solicitação de recuperação requer conexão ativa.                                                                                            |
| Campo E-mail (`forgot-email-input`)                          |      Existe      |   **Adaptar**    | `<UInput size="lg">` atual fica abaixo de `48px` e usa `md:text-sm` do tema padrão Nuxt UI v4; aplicar `:ui="{ base: 'min-h-12 sm:min-h-10 text-base sm:text-sm' }"`, `inputmode="email"`, `autocapitalize="none"` e `spellcheck="false"`. |
| CTA `"Enviar Link de Recuperação"` (`forgot-submit-btn`)     |      Existe      |   **Adaptar**    | `<UButton size="lg">` atual herda `label: 'truncate'` do `.nuxt/ui/button.ts` (risco de corte em `320px`) e altura `< 56px`. Aplicar `h-14 sm:h-11`, quebra segura no slot `label` e `:disabled` quando `!isOnline` ou `isSubmitting`.     |
| Guarda offline em `handleSubmit`                             |     Ausente      |   **Adaptar**    | Adicionar guarda explícita `if (!isOnline.value)` antes de `requestPasswordReset(event.data)` para impedir disparo de `$fetch` sem rede e nunca enfileirar na outbox.                                                                      |
| Link `"Voltar para o login"` (`back-to-login-link`)          |      Existe      |   **Adaptar**    | `<NuxtLink>` atual tem altura intrínseca de ~`16px`. Adicionar `min-h-11 px-3 py-2 rounded-md` e estilo `focus-visible` mantendo o visual discreto atual.                                                                                  |
| Conectividade (`useNetworkStatus`)                           | Novo (Spec `02`) |   **Consumir**   | Consumir `const { isOnline } = useNetworkStatus()` sem registrar listeners duplicados na página.                                                                                                                                           |
| `shared/schemas/auth.schema.ts` (`forgotPasswordSchema`)     |      Existe      |  **Já existe**   | Schema compartilhado (`trim().toLowerCase()` + `z.email`) reutilizado sem alterações.                                                                                                                                                      |
| `server/api/auth/forgot-password.post.ts` e `AuthService`    |      Existe      |  **Já existe**   | Rate limit (`3` req / `15 min`), resposta neutra `200 OK` e hash SHA-256 intactos.                                                                                                                                                         |

---

## 3. Comportamento por Breakpoint

| Breakpoint | Largura       | Layout e Comportamento em `/forgot-password`                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| :--------- | :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`base`** | `320px–639px` | Coluna única dentro do card de `auth.vue` (`w-full max-w-md`). Em `320px` (largura útil interna ~`238px–246px`), título `text-xl` e alerta offline quebram em múltiplas linhas sem overflow horizontal (`scrollWidth <= clientWidth`). Input `forgot-email-input` com `min-h-12` (`48px`) e `text-base` (`16px` anti-zoom iOS). CTA `forgot-submit-btn` com `h-14` (`56px`) e quebra segura em até 2 linhas centralizadas em `320px` (1 linha em `390px+`). Link `back-to-login-link` com `min-h-11` (`44px`). |
| **`sm`**   | `>= 640px`    | Card estabiliza na largura máxima `max-w-md` (`448px`), centralizado na viewport. `<h1>` assume `text-2xl`, input transiciona para `sm:min-h-10 sm:text-sm` (`40px` / `14px`) e CTA assume `sm:h-11` (`44px`) em linha única folgada.                                                                                                                                                                                                                                                                          |
| **`md`**   | `>= 768px`    | Mantém o mesmo card `max-w-md` (`p-6 sm:p-8` via `auth.vue`), espaçamento `space-y-5` na raiz e `space-y-4` no `<UForm>`.                                                                                                                                                                                                                                                                                                                                                                                      |
| **`lg`**   | `>= 1024px`   | Layout idêntico ao desktop atual (`max-w-md` centrado sobre `bg-asphalt-bg`), sem sidebar/topbar operacional (layout `auth`).                                                                                                                                                                                                                                                                                                                                                                                  |
| **`xl`**   | `>= 1280px`   | Mesma centralização e proporções de `lg`, garantindo zero regressão visual ou nos testes E2E desktop.                                                                                                                                                                                                                                                                                                                                                                                                          |

---

## 4. Componentes

### 4.1 `app/pages/forgot-password.vue` _(Dona: esta spec)_

- **Responsabilidade:** Página pública de solicitação de link de recuperação de senha. Renderiza título e instruções, alertas de erro/sucesso/offline, formulário `UForm` validado por `forgotPasswordSchema`, ação de envio via `useAuthSession().requestPasswordReset()` e link de retorno para `/login`.
- **Props / Emits:** Não aplicável (componente de página Nuxt com `definePageMeta({ layout: 'auth' })`). Não exige extração de subcomponentes novos — após adaptação permanecerá em ~`130–145` linhas (bem abaixo do limite `<= 250` linhas do Gate G4).
- **Variações responsivas e preservação desktop:**
  - Raiz `<div data-testid="screen-forgot-password" class="space-y-5">` mantida intacta.
  - Cabeçalho: `<h1 class="mt-1 font-display text-xl leading-tight font-bold text-white uppercase sm:text-2xl">`.
  - Alerta offline (`v-if="!isOnline"`): posicionado antes do `<UForm>` para sinalizar imediatamente ao motorista sem deslocar a ordem de campos nem alterar a DOM quando online.
  - `UInput` (`data-testid="forgot-email-input"`): preserva `type="email"`, `autocomplete="email"`, `icon="i-lucide-mail"`, `size="lg"`, `class="w-full"` e recebe `:ui="{ base: 'min-h-12 text-base sm:min-h-10 sm:text-sm' }"` mais `inputmode="email"`, `autocapitalize="none"` e `spellcheck="false"`.
  - `UButton` (`data-testid="forgot-submit-btn"`): preserva `type="submit"`, `block`, `size="lg"`, `color="primary"`, `:loading="isSubmitting"`, `label="Enviar Link de Recuperação"`, passando `:disabled="!isOnline || isSubmitting"` e `:ui="{ base: 'h-14 px-4 sm:h-11', label: 'whitespace-normal text-center leading-tight' }"` para neutralizar o `truncate` padrão do tema `@nuxt/ui` v4 em `320px`.
  - `NuxtLink` (`data-testid="back-to-login-link"`): preserva `to="/login"` e adiciona `min-h-11 justify-center rounded-md px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default`.
- **`data-testid` preservados:** `screen-forgot-password`, `forgot-error-alert`, `forgot-success-alert`, `forgot-email-input`, `forgot-submit-btn`, `back-to-login-link`. **Adicionado:** `forgot-offline-alert`.

### 4.2 Artefatos Consumidos _(Dono único em outras specs)_

- **`app/layouts/auth.vue` — Dona: [`03-login.md`](./03-login.md):** Fornece o wrapper `data-testid="auth-layout"`, emblema `ESTRADA+`, card `<main>` com borda `amber-default/60` e rodapé institucional. Qualquer ajuste estrutural do shell de autenticação (`min-h-dvh`, safe areas `pt-safe`/`pb-safe`, padding mobile do card) é definido exclusivamente na spec `03`, sendo herdado automaticamente por `/forgot-password`.
- **`app/components/ui/AppRoadDivider.vue` — Dona: [`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md):** Divisor tracejado rodoviário exibido no topo do card dentro de `auth.vue`.
- **`app/composables/useNetworkStatus.ts` — Dona: [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md):** Provê `isOnline: Ref<boolean>` reativo com registro singleton no cliente, dispensando listeners em `window` dentro da página.
- **`app/composables/useAuthSession.ts` e `app/middleware/auth.global.ts` — Dona: [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md):** `auth.global.ts` já inclui `/forgot-password` em `PUBLIC_AUTH_ROUTES`, permitindo acesso livre sem sessão; `useAuthSession` provê `requestPasswordReset` e `extractAuthErrorMessage`.

---

## 5. Estados

| Estado                        | Condição                                                                                       | Comportamento Visual e Funcional em `/forgot-password`                                                                                                                                                                                                                                                                                                                                                                                                             |
| :---------------------------- | :--------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vazio / Inicial**           | `isOnline === true`, `email === ''`, sem alertas                                               | Exibe cabeçalho, campo de e-mail limpo, CTA `"Enviar Link de Recuperação"` habilitado e link `"Voltar para o login"`.                                                                                                                                                                                                                                                                                                                                              |
| **Loading**                   | Submissão válida em andamento (`isSubmitting === true`)                                        | `forgot-submit-btn` exibe indicador `:loading="isSubmitting"` e fica desabilitado até a resposta de `POST /api/auth/forgot-password`, evitando cliques duplos contra o rate limiter. Alertas anteriores são limpos ao iniciar o envio.                                                                                                                                                                                                                             |
| **Sucesso**                   | Resposta `200 OK` de `requestPasswordReset`                                                    | Exibe `<UAlert data-testid="forgot-success-alert" color="success" variant="subtle" title="Solicitação registrada">` com a mensagem neutra do servidor (`"Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha em instantes."`), sem expor existência da conta.                                                                                                                                                                           |
| **Erro (Validação ou HTTP)**  | E-mail inválido no Zod, HTTP `429` (após 3 req / 15 min) ou erro inesperado com rede oscilante | Falha de schema exibe `"Informe um endereço de e-mail válido."` no `UFormField` mantendo o input habilitado. Erro HTTP (`429` / `5xx`) exibe `<UAlert data-testid="forgot-error-alert" color="error" variant="subtle">` via `extractAuthErrorMessage`.                                                                                                                                                                                                             |
| **Offline**                   | `!isOnline` (`useNetworkStatus().isOnline.value === false`)                                    | Exibe `<UAlert data-testid="forgot-offline-alert" color="warning" variant="subtle" icon="i-lucide-wifi-off">` informando necessidade de internet, desabilita `forgot-submit-btn` (`:disabled` quando `!isOnline` ou `isSubmitting`) e impede envio sem gravar na outbox. O campo `forgot-email-input` permanece editável e `back-to-login-link` permanece navegável. Ao retornar `isOnline = true`, o alerta some e o CTA reabilita preservando o e-mail digitado. |
| **Pendente de sincronização** | **Não aplicável**                                                                              | A solicitação de Magic Link não é enfileirada na `outbox` do IndexedDB (operação estritamente online). Eventuais pendências de Viagens/Despesas de sessão anterior permanecem isoladas no IndexedDB sem exibição nesta rota pública.                                                                                                                                                                                                                               |
| **Conflito (`409`)**          | **Não aplicável**                                                                              | Endpoint `POST /api/auth/forgot-password` não opera sobre registros versionados por `expectedUpdatedAt` nem gera estado `conflito`.                                                                                                                                                                                                                                                                                                                                |

---

## 6. Formulários e Offline

### 6.1 Campos e Validação Zod

- **Formulário único (`<UForm>`):**
  - `email`: campo obrigatório (`name="email"`), `type="email"`, `autocomplete="email"`, `inputmode="email"`, `autocapitalize="none"`, `spellcheck="false"`, placeholder `"motorista@estrada.com.br"`.
- **Schema compartilhado (`#shared/schemas/auth.schema`):**
  - Utiliza exclusivamente `forgotPasswordSchema` (`ForgotPasswordInput`), que aplica `trim().toLowerCase()` e valida `z.email('Informe um endereço de e-mail válido.')`.
  - O mesmo schema é validado no servidor via `readValidatedBody(event, forgotPasswordSchema.parse)` em [server/api/auth/forgot-password.post.ts](../../server/api/auth/forgot-password.post.ts). Nenhum `z.object(` é declarado em `app/`.

### 6.2 Política Offline e Regras de Sincronização

1. **Bloqueio informativo sem fila local:** Envio de e-mail de recuperação requer geração imediata de token em `password_reset_tokens` e entrega SMTP no servidor (`NetworkOnly` no Service Worker, conforme [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) §1.2). Portanto, **não há enfileiramento na outbox** nem replay automático posterior (evitando disparar múltiplos links expirados ou atingir `429` na reconexão).
2. **Dupla proteção (UI + Handler):** Além de `:disabled="!isOnline || isSubmitting"` no botão, `handleSubmit` verifica `if (!isOnline.value)` antes de chamar `requestPasswordReset(event.data)` para bloquear submissões por tecla `Enter` ou estado transitório.
3. **Continuidade de digitação:** O campo `forgot-email-input` não é travado offline; se o motorista perdeu sinal em trecho de serra enquanto digitava o e-mail, o texto permanece em `formState.email` para envio imediato assim que `isOnline` voltar a `true`.

```vue
<!-- Trecho ilustrativo de adaptações em app/pages/forgot-password.vue -->
<script setup lang="ts">
const { isOnline } = useNetworkStatus()

async function handleSubmit(event: FormSubmitEvent<ForgotPasswordInput>): Promise<void> {
  if (!isOnline.value) {
    errorMessage.value = 'Sem conexão com a internet. Aguarde o sinal para enviar o link.'
    return
  }
  // fluxo existente: requestPasswordReset(event.data)
}
</script>

<template>
  <UAlert
    v-if="!isOnline"
    color="warning"
    variant="subtle"
    icon="i-lucide-wifi-off"
    data-testid="forgot-offline-alert"
    title="Sem conexão com a internet"
    description="O envio do link de recuperação exige rede ativa. Quando o sinal voltar, você poderá enviar normalmente."
  />

  <UInput
    v-model="formState.email"
    type="email"
    inputmode="email"
    autocapitalize="none"
    spellcheck="false"
    :ui="{ base: 'min-h-12 text-base sm:min-h-10 sm:text-sm' }"
    data-testid="forgot-email-input"
  />

  <UButton
    type="submit"
    block
    size="lg"
    color="primary"
    :loading="isSubmitting"
    :disabled="!isOnline || isSubmitting"
    label="Enviar Link de Recuperação"
    data-testid="forgot-submit-btn"
    :ui="{ base: 'h-14 px-4 sm:h-11', label: 'whitespace-normal text-center leading-tight' }"
    class="font-display font-semibold tracking-wider uppercase"
  />

  <NuxtLink
    to="/login"
    data-testid="back-to-login-link"
    class="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-3 py-2 font-mono text-xs text-highway-muted underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
  />
</template>
```

---

## 7. Biometria

- **Ocorrências no protótipo:** A UX biométrica existe em `estrada-plus-prototype.html` na `Tela 2` (`renderLogin`, botão `"Entrar rapidamente com Biometria"`, `L593–596`), na `Tela 3` (`renderBiometrics`, `L603–648`) e na `Tela 10` (`renderSettings`, `L1327–1333`). Não há tela de recuperação de senha nem qualquer menção biométrica associada no protótipo.
- **Ocorrências no código atual:** Nenhuma em `app/pages/forgot-password.vue` ou `app/layouts/auth.vue`.
- **Decisão adotada:** **Sem ocorrência nesta rota (herda integralmente a decisão de [`00-overview.md`](./00-overview.md) §7.1 e [`03-login.md`](./03-login.md)).** O sistema é web e toda UX biométrica foi descartada; `/forgot-password` opera exclusivamente via solicitação de Magic Link por e-mail.

---

## 8. Acessibilidade e Desempenho

- **Alvos de toque (`44–56px`):**
  - `forgot-email-input`: `min-h-12` (`48px`) em `< sm` e `sm:min-h-10` (`40px`) em `>= sm`.
  - `forgot-submit-btn`: `h-14` (`56px` — padrão cabine) em `< sm` e `sm:h-11` (`44px`) em `>= sm`.
  - `back-to-login-link`: `min-h-11` (`44px`) com área lateral ampliada (`px-3 py-2`).
- **Prevenção de auto-zoom no iOS Safari:**
  - Slot `base` do `UInput` força `text-base sm:text-sm` (`16px` no mobile `< 640px`, preservando `14px` em `>= 640px`), impedindo o zoom automático do Safari ao focar o input.
- **Quebra segura em `320px`:**
  - Sobrescrever `label: 'whitespace-normal text-center leading-tight'` no `:ui` do `UButton` evita que `"Enviar Link de Recuperação"` seja truncado com reticências em viewports `320px` (onde a largura interna do card é ~`238–246px`).
- **Foco, teclado e semântica (`vuejs-accessibility`):**
  - Ordem de tabulação sequencial: `forgot-email-input` → `forgot-submit-btn` → `back-to-login-link`.
  - `back-to-login-link` recebe `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default`; inputs e botões mantêm anel de foco do `@nuxt/ui`.
  - `<UFormField label="E-mail Cadastrado" name="email" required>` vincula rótulo e erro de validação ao `<input>` de forma acessível; submissão via `Enter` suportada nativamente.
  - Contraste elevado no tema Night Highway (`#ffffff`/`#f3f4f6` e `#9ca3af` sobre `#1d1d20`, acima de `4.5:1`).
- **Imagens, listas longas e hidratação SSR:**
  - Rota não utiliza imagens rasterizadas nem listas extensas; ícones `i-lucide-mail`, `i-lucide-wifi-off` e `i-lucide-arrow-left` acompanham textos descritivos.
  - `useNetworkStatus()` inicia com `isOnline = true` no SSR e sincroniza `navigator.onLine` apenas após `onMounted`, garantindo HTML idêntico na hidratação SSR/CSR (`docs/4.x/guide/best-practices/hydration`).

---

## 9. Estratégia de Testes

### 9.1 Testes de Componente / Nuxt (`test/nuxt/auth-pages.spec.ts`)

1. **Preservação dos testes atuais:** Manter o fluxo existente de sucesso (`forgot-success-alert`) e rate limit `429` (`forgot-error-alert`).
2. **Validação Zod local:** Submeter e-mail inválido/vazio e validar exibição de `"Informe um endereço de e-mail válido."`, ausência de chamada a `POST /api/auth/forgot-password` e permanência do input habilitado.
3. **Cenário Offline → Online:**
   - Simular `isOnline = false` (`useNetworkStatus` / evento `offline`): verificar presença de `forgot-offline-alert`, atributo `disabled` em `forgot-submit-btn`, bloqueio no trigger de `submit` (zero requisições HTTP e zero gravações na `outbox` IndexedDB) e manutenção de `forgot-email-input` editável.
   - Simular retorno para `isOnline = true`: confirmar remoção de `forgot-offline-alert`, reabilitação de `forgot-submit-btn` e envio bem-sucedido preservando o e-mail já preenchido.
4. **Classes de ergonomia:** Verificar presença das classes `min-h-12`, `text-base`, `sm:text-sm` no input, `h-14`, `sm:h-11` no botão e `min-h-11` no `back-to-login-link`.

### 9.2 Testes E2E (`test/e2e/auth.spec.ts`)

1. **Desktop (`1280×800`):** Preservar integralmente o teste existente `/login` → `forgot-password-link` → `/forgot-password` → envio e exibição de `forgot-success-alert`, acrescentando verificação de retorno via `back-to-login-link`.
2. **Mobile (`390×844` e verificação de borda em `320×568`):**
   - Acessar `/forgot-password` (via clique em `forgot-password-link` em `/login`).
   - Validar ausência de overflow horizontal (`document.documentElement.scrollWidth <= window.innerWidth`) em `390×844` e `320×568`.
   - Conferir `boundingBox()` real: `forgot-email-input` com `height >= 48`, `forgot-submit-btn` com `height >= 56` (e texto `"Enviar Link de Recuperação"` visível sem corte horizontal), `back-to-login-link` com `height >= 44`.
   - Conferir `getComputedStyle(input).fontSize` >= `16px` em `390×844`.
3. **Offline / Reconexão (`context.setOffline(true/false)`):**
   - Em `/forgot-password` hidratada no mobile (`390×844`), ativar `context.setOffline(true)`: validar `forgot-offline-alert` visível e `forgot-submit-btn` desabilitado, sem chamadas HTTP.
   - Preencher o e-mail offline, restaurar `context.setOffline(false)`, confirmar reabilitação do botão, submeter e validar `forgot-success-alert`.

### 9.3 Verificações Visuais

- Validar no Playwright/inspeção visual que em `320×568` o rótulo `"Enviar Link de Recuperação"` quebra em duas linhas equilibradas dentro do botão `h-14` e que em `390×844` o alerta `forgot-offline-alert` mantém todo o card visível sem cortar o `back-to-login-link`.

---

## 10. Gates da CONSTITUTION Aplicáveis

| Gate    | Comando / Verificação           | Aplicação em `04-forgot-password`                                                                                                                                                                                                   |
| :------ | :------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **G1**  | `npm run format:check`          | Formatação Prettier em `app/pages/forgot-password.vue` e arquivos de teste.                                                                                                                                                         |
| **G2**  | `npm run lint`                  | Zero erros/warnings (`--max-warnings 0`): `better-tailwindcss`, `vuejs-accessibility`, `no-console`, sem `any`/`@ts-ignore` e sem `z.object(` fora de `shared/schemas/`.                                                            |
| **G3**  | `npm run typecheck`             | `vue-tsc` (`strict: true`, `exactOptionalPropertyTypes: true`, `noUncheckedIndexedAccess: true`).                                                                                                                                   |
| **G4**  | Complexidade e tamanho (`lint`) | `forgot-password.vue <= 250` linhas (`~130–145` esperadas), funções `<= 50` linhas e complexidade `<= 10`.                                                                                                                          |
| **G5**  | `npm run dup:check`             | `jscpd <= 3%`: ao replicar o padrão de alerta offline entre `login.vue`, `forgot-password.vue` e `reset-password.vue`, evitar blocos idênticos `>= 50` tokens / `6` linhas (ou extrair componente leve na spec `03` se necessário). |
| **G6**  | `npm run unused:check`          | `knip` sem imports ou símbolos mortos.                                                                                                                                                                                              |
| **G7**  | `npm run deps:check`            | `dependency-cruiser` garantindo fluxo `app/** → shared/**` e ausência de imports `pages/** → pages/**`.                                                                                                                             |
| **G8**  | `npm run test:arch`             | `test/arch/layers.spec.ts` verificando isolamento de camadas e validação Zod em `server/api/auth/forgot-password.post.ts`.                                                                                                          |
| **G9**  | `npm run test:coverage`         | Cobertura `>= 90%` das linhas/branches alteradas em `forgot-password.vue` e manutenção dos limites globais (`>= 80%` / `>= 75%` branches).                                                                                          |
| **G10** | `npm run build`                 | Build Nuxt 4 + `@vite-pwa/nuxt` sem erros, garantindo precache dos chunks de `/forgot-password`.                                                                                                                                    |
| **G11** | `npm run audit:check`           | Zero vulnerabilidades `high`/`critical` (nenhuma dependência adicionada nesta spec).                                                                                                                                                |
| **G12** | `npm run secrets:check`         | `secretlint` limpo; testes sem tokens/senhas reais hardcoded.                                                                                                                                                                       |
| **G13** | `npm run test:e2e`              | `test/e2e/auth.spec.ts` verde em desktop (`1280×800`) e mobile (`390×844` / `320×568`), incluindo fluxo offline.                                                                                                                    |
| **G14** | `npm run test:load:smoke`       | **Não aplicável diretamente** nesta spec (sem alteração em endpoints `server/api/`, queries, middleware global ou rota SSR crítica nova).                                                                                           |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### 11.1 Critérios de Aceite

- [ ] `/forgot-password` renderiza dentro de `auth.vue` sem overflow horizontal (`scrollWidth <= clientWidth`) em `320px`, `390px`, `768px`, `1024px` e `1280px`.
- [ ] `forgot-email-input` atinge `>= 48px` (`min-h-12`) e `16px` (`text-base`) em `< 640px`, retornando para `sm:text-sm` (`14px`) em `>= 640px` sem zoom automático no iOS.
- [ ] CTA `"Enviar Link de Recuperação"` (`forgot-submit-btn`) possui altura `56px` (`h-14`) em `< 640px` e `44px` (`sm:h-11`) em `>= 640px`, com quebra segura em `320px` sem truncamento (`...`).
- [ ] `back-to-login-link` possui área de toque `>= 44px` (`min-h-11`) e navega corretamente para `/login`.
- [ ] Quando `!isOnline`, `forgot-offline-alert` é exibido, `forgot-submit-btn` fica desabilitado, nenhuma requisição HTTP é disparada (inclusive via `Enter`) e nenhum registro entra na `outbox` do IndexedDB.
- [ ] Ao recuperar conexão (`isOnline === true`), `forgot-offline-alert` desaparece, `forgot-submit-btn` reabilita e o e-mail já digitado permanece intacto.
- [ ] Todos os `data-testid` atuais (`screen-forgot-password`, `forgot-error-alert`, `forgot-success-alert`, `forgot-email-input`, `forgot-submit-btn`, `back-to-login-link`) e o layout desktop permanecem preservados.
- [ ] Nenhuma UI ou menção biométrica existe nesta rota.
- [ ] `npm run quality` (G1–G13 aplicáveis) aprovado após implementação.

### 11.2 Dependências de Outras Specs

- **[`01-fundacao-responsiva.md`](./01-fundacao-responsiva.md):** Tokens Night Highway, meta `viewport`/`format-detection`, `AppRoadDivider.vue` e diretrizes de toque/anti-zoom.
- **[`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md):** `useNetworkStatus.ts` (`isOnline`), `auth.global.ts` (`PUBLIC_AUTH_ROUTES`) e precache PWA (`@vite-pwa/nuxt`).
- **[`03-login.md`](./03-login.md):** Spec dona de `app/layouts/auth.vue` e origem do fluxo via `forgot-password-link`.

### 11.3 Pontos em Aberto

1. **Refresh direto (F5) de `/forgot-password` offline:** Na spec [`02-offline-sincronizacao.md`](./02-offline-sincronizacao.md) (§1.2), a lista explícita de documentos HTML com estratégia `NetworkFirst` no Workbox citou apenas as rotas operacionais (`/`, `/trips`, `/expenses`, `/settings`, `/reports/print`). Confirmar durante a configuração do `@vite-pwa/nuxt` a inclusão das rotas públicas de autenticação (`/login`, `/forgot-password`, `/reset-password`) no cache `NetworkFirst` de HTML para suportar também recarregamento completo sem rede (além da navegação client-side via chunks precacheados).
2. **Prevenção de duplicação (`jscpd`, Gate G5) entre telas de auth:** Se `/login`, `/forgot-password` e `/reset-password` compartilharem marcação idêntica de alerta offline acima de `50` tokens / `6` linhas, avaliar durante a implementação das specs `03`–`05` a extração de um pequeno componente compartilhado sob propriedade da spec `03` ou variação enxuta de atributos/mensagens.

---

## Sugestões Futuras / Fora de Escopo

- **Recuperação por CPF:** O protótipo ([estrada-plus-prototype.html](../../estrada-plus-prototype.html), `L568–569`) apresenta o campo `"CPF ou E-mail"` na tela de login. Conforme [`00-overview.md`](./00-overview.md) (§7.4 e §9.1), identificação por CPF e cadastro público ficaram fora de escopo; `/forgot-password` permanece exclusivamente baseada em `forgotPasswordSchema` (`email`).
