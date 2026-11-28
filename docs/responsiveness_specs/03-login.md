# 03 — Especificação de Tela: Login (`/login`)

> **Status:** Especificação técnica (Fase 1/2 — sem alteração de código-fonte ou dependências)
> **Dona de:** `app/pages/login.vue`, `app/layouts/auth.vue` _(consumido por `04-forgot-password.md` e `05-reset-password.md`)_
> **Base normativa:** [CONSTITUTION.md](../../.agents/CONSTITUTION.md) (v2.0.0) · [00-overview.md](./00-overview.md) · [01-fundacao-responsiva.md](./01-fundacao-responsiva.md) · [02-offline-sincronizacao.md](./02-offline-sincronizacao.md)
> **Referência Mobile:** [estrada-plus-prototype.html](../../estrada-plus-prototype.html) (`L542–601` Tela 2 Login · `L603–648` Tela 3 Biometria — removida)
> **Arquivos atuais avaliados:** [login.vue](../../app/pages/login.vue) (`125` linhas) · [auth.vue](../../app/layouts/auth.vue) (`43` linhas) · [useAuthSession.ts](../../app/composables/useAuthSession.ts) (`204` linhas) · [auth.global.ts](../../app/middleware/auth.global.ts) (`29` linhas) · [auth.schema.ts](../../shared/schemas/auth.schema.ts) (`71` linhas)

---

## 1. Visão Geral

Esta especificação define a adaptação responsiva mobile-first (padrão cabine) e o comportamento offline-first da rota pública `/login`, bem como a evolução do layout compartilhado [`app/layouts/auth.vue`](../../app/layouts/auth.vue), do qual esta spec é **dona única**.

### Mapeamento Protótipo × Implementação Nuxt

| Origem em `estrada-plus-prototype.html` |   Faixa    | Alvo no Nuxt 4                                 |      Relação       | Decisão                                                                                                                                                                                                                                |
| :-------------------------------------- | :--------: | :--------------------------------------------- | :----------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tela 2 — `renderLogin`**              | `L542–601` | `app/pages/login.vue` + `app/layouts/auth.vue` | **1:1 (adaptada)** | Preserva layout desktop `Night Highway` e aplica ergonomia mobile (`min-h-dvh`, safe areas, inputs `48px` / `16px`, CTA `56px`, link `>= 44px`) + aviso offline. Exclui aba `Criar Conta`, campo `CPF` e checkbox `Lembrar` (ver §12). |
| **Tela 3 — `renderBiometrics`**         | `L603–648` | _Nenhuma rota/página_                          |    **Removida**    | Aplicativo web não implementa desbloqueio biométrico nativo; botão biométrico (`L593–596`) e Tela 3 (`L603–648`) são descartados definitivamente (ver §7).                                                                             |

---

## 2. Estado Atual × Alvo

| Artefato / Elemento                    |   Situação    | Estado Atual                                                                                                                                                                                                                          | Estado Alvo                                                                                                                                                                                                                                                                                                                    | Spec Dona                  |
| :------------------------------------- | :-----------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------- |
| `app/layouts/auth.vue`                 |  **Adaptar**  | Usa `min-h-screen`, `px-4 py-10`, card com `p-6 sm:p-8` e `AppRoadDivider` (`mb-6`), sem utilitários de safe area (`pt-safe`, `pb-safe`, `px-safe`).                                                                                  | Usa `min-h-dvh`, `pt-safe`, `pb-safe`, `px-safe`, padding interno `p-5 sm:p-8` no card, espaçamento compacto em telas curtas/paisagem e preservação integral de marca, bordas, rodapé e `data-testid="auth-layout"` em `>= sm`.                                                                                                | **`03-login`**             |
| `app/pages/login.vue`                  |  **Adaptar**  | Inputs `UInput size="lg"` sem altura mínima `48px` garantida e sem classe explícita `text-base sm:text-sm`; CTA `UButton size="lg"` (~`38px`); `NuxtLink` `Esqueceu sua senha?` inline (~`16px` altura); sem aviso de estado offline. | Inputs com `min-h-12 sm:min-h-11` e `text-base sm:text-sm`, atributos de teclado (`inputmode="email"`, `autocapitalize="none"`, `spellcheck="false"`); CTA `h-14 sm:h-11`; link `Esqueceu sua senha?` `inline-flex min-h-11 items-center`; `UAlert` `login-offline-alert` quando sem rede + desabilitação preventiva do envio. | **`03-login`**             |
| `app/components/ui/AppRoadDivider.vue` | **Já existe** | Linha tracejada amarela decorativa (`road-divider`, `aria-hidden="true"`).                                                                                                                                                            | Reutilizado sem modificações em `auth.vue`.                                                                                                                                                                                                                                                                                    | `01-fundacao-responsiva`   |
| `shared/schemas/auth.schema.ts`        | **Já existe** | `loginSchema` (`email` normalizado + `password` `8–128` chars), `sessionUserSchema`.                                                                                                                                                  | Nenhuma alteração no schema; continua fonte única de verdade entre `UForm` e `POST /api/auth/login`.                                                                                                                                                                                                                           | Existente                  |
| `app/composables/useNetworkStatus.ts`  | **Consumir**  | Inexistente atualmente.                                                                                                                                                                                                               | Consumido por `login.vue` para observar `isOnline` de forma hydration-safe (após `onMounted`).                                                                                                                                                                                                                                 | `02-offline-sincronizacao` |
| `app/composables/useAuthSession.ts`    | **Consumir**  | `fetchSession()` limpa sessão em qualquer erro; `extractAuthErrorMessage` cai no fallback de credenciais em `FetchError` de rede; sem `sessionSnapshot`.                                                                              | Grava e lê `sessionSnapshot` (`SessionUser`) no IndexedDB; diferencia erro HTTP `401`/`403` de falha de rede offline; distingue mensagem de erro de conexão no login.                                                                                                                                                          | `02-offline-sincronizacao` |
| `app/middleware/auth.global.ts`        | **Consumir**  | Em falha de rede no cold start, redireciona para `/login`.                                                                                                                                                                            | Quando já autenticado previamente via `sessionSnapshot` e sem rede, mantém `user.value` e redireciona `/login` → `/` preservando acesso operacional offline.                                                                                                                                                                   | `02-offline-sincronizacao` |
| Biometria (`L593–596`, `L603–648`)     | **Descartar** | Presente apenas no protótipo HTML (`renderLogin` e `renderBiometrics`).                                                                                                                                                               | Removida definitivamente; substituída pela sessão selada persistida + `sessionSnapshot` offline.                                                                                                                                                                                                                               | **`03-login`**             |

---

## 3. Comportamento por Breakpoint

O fluxo `/login` (junto de `auth.vue`) não possui sidebar nem barra de abas inferior; o foco é manter o formulário legível, ergonômico e sem overflow horizontal ou corte por teclado virtual desde `320px`.

```text
base (320–639px, ex. 390×844)             sm / md / lg / xl (>= 640px)
┌────────────────────────────────┐        ┌──────────────────────────────────────┐
│ pt-safe · px-4 px-safe         │        │        Centralizado (min-h-dvh)      │
│   [ícone] ESTRADA +            │        │          [ícone] ESTRADA +           │
│   Owner-Operator Telematics    │        │       Owner-Operator Telematics      │
├────────────────────────────────┤        ├──────────────────────────────────────┤
│ Card (p-5, road-divider mb-4)  │        │ Card max-w-md (p-8, road-divider)    │
│  ACESSO DO MOTORISTA           │        │  ACESSO DO MOTORISTA                 │
│  Entrar no Painel              │        │  Entrar no Painel                    │
│  [Alertas: reset/offline/erro] │        │  [Alertas: reset/offline/erro]       │
│  E-mail [min-h-12, text-base]  │        │  E-mail [sm:min-h-11, sm:text-sm]    │
│  Senha  [min-h-12, text-base]  │        │  Senha  [sm:min-h-11, sm:text-sm]    │
│  [ ENTRAR NO PAINEL (h-14) ]   │        │  [ ENTRAR NO PAINEL (sm:h-11) ]      │
│  ── border-t ──                │        │  ── border-t ──                      │
│  Esqueceu sua senha? (min-h-11)│        │  Esqueceu sua senha? (min-h-11)      │
└────────────────────────────────┘        └──────────────────────────────────────┘
│ pb-safe · Sessão Criptografada │        │    Telemetria • Sessão Criptografada │
└────────────────────────────────┘        └──────────────────────────────────────┘
```

| Breakpoint |   Largura   | Layout `auth.vue`                                                                                                                                               | Card & Formulário `login.vue`                                                                                     | Alvos & Tipografia                                                                                                          |
| :--------- | :---------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- |
| **`base`** | `320–639px` | `min-h-dvh`, `px-4 py-6`, `px-safe`, `pt-safe`, `pb-safe`, bloco de marca compacto (`space-y-4`), rolagem natural quando o teclado virtual reduz a altura útil. | Card `w-full max-w-md p-5`; `AppRoadDivider` com `mb-4`; cabeçalho da página `space-y-4`; `<h1>` `text-2xl`.      | Inputs `min-h-12` (`48px`) e `text-base` (`16px`, anti-zoom iOS); CTA `h-14` (`56px`); link `min-h-11` (`44px`).            |
| **`sm`**   | `>= 640px`  | `sm:py-10`, centralização vertical confortável (`justify-center`), espaçamento padrão (`sm:space-y-6`).                                                         | Card passa para `sm:p-8`, `AppRoadDivider` com `sm:mb-6`, espaçamento `sm:space-y-5` (idêntico ao desktop atual). | Inputs retornam a `sm:min-h-11 sm:text-sm`; CTA ajusta para `sm:h-11 sm:text-sm`; link mantém `min-h-11` e texto `text-xs`. |
| **`md`**   | `>= 768px`  | Idêntico ao `sm` (`max-w-md` centralizado no viewport escuro `#141416`).                                                                                        | Preserva exatamente a geometria atual de tablet/desktop.                                                          | Sem alterações estruturais adicionais em `md`.                                                                              |
| **`lg`**   | `>= 1024px` | Mantém container `max-w-md` centrado sem `AppSidebar` nem `AppTopBar` (layout dedicado `auth`).                                                                 | Preserva 100% da aparência e `data-testid` atuais.                                                                | Sem alterações estruturais adicionais em `lg`.                                                                              |
| **`xl`**   | `>= 1280px` | Mantém centralização com fundo `bg-asphalt-bg` em toda a viewport.                                                                                              | Sem alargamento do card além de `max-w-md` (`448px`) para manter largura ótima de leitura de formulário.          | Sem alterações estruturais adicionais em `xl`.                                                                              |

> **Nota para paisagem mobile / teclado virtual ativo:** Ao usar `min-h-dvh` junto de `overflow-y-auto` no wrapper raiz (em vez de `overflow-hidden`), se o smartphone estiver em paisagem (`~390px` de altura) ou com teclado virtual aberto, o usuário consegue rolar verticalmente até `login-submit-btn` e `forgot-password-link` sem clipping.

---

## 4. Componentes

### 4.1 `app/layouts/auth.vue` _(Dona: `03-login`)_

- **Papel e consumidores:** Layout raiz único das rotas públicas de autenticação: `/login` (`03-login`), `/forgot-password` (`04-forgot-password`) e `/reset-password` (`05-reset-password`).
- **Props / Emits / Slots:** Sem props/emits (layout Nuxt 4 padrão com `<slot />` único dentro de `<main>`).
- **Responsabilidade:** Prover fundo Night Highway (`bg-asphalt-bg`), emblema `ESTRADA +`, subtítulo `Owner-Operator Telematics`, container `<main>` com borda `border-amber-default/60`, divisor `AppRoadDivider` e rodapé institucional. **Não** realiza chamadas HTTP nem lê estado de rede (respeitando SRP e evitando impacto nos consumidores `04` e `05`).
- **Mudanças responsivas sem quebrar desktop:**
  1. Trocar `min-h-screen` por `min-h-dvh` e adicionar `pt-safe pb-safe px-safe` (`@utility` definidos em `01-fundacao-responsiva.md`).
  2. Ajustar padding vertical/interno mobile-first: `px-4 py-6 sm:py-10` no container externo; `space-y-4 sm:space-y-6` no wrapper `max-w-md`; `p-5 sm:p-8` no `<main>`; `mb-4 sm:mb-6` no `<AppRoadDivider />`.
  3. Em telas `>= sm` (`640px+`), todos os espaçamentos (`sm:py-10`, `sm:space-y-6`, `sm:p-8`, `sm:mb-6`) convergem exatamente para os valores originais atuais.
  4. Preservar `data-testid="auth-layout"` e texto `'ESTRADA'` (verificados por `test/nuxt/auth-pages.spec.ts`).

```vue
<!-- Trecho ilustrativo de classes responsivas em app/layouts/auth.vue -->
<template>
  <div
    data-testid="auth-layout"
    class="flex min-h-dvh flex-col items-center justify-center overflow-y-auto bg-asphalt-bg px-4 py-6 pt-safe px-safe pb-safe text-highway-fg sm:py-10"
  >
    <div class="w-full max-w-md space-y-4 sm:space-y-6">
      <!-- Marca ESTRADA+ (ícone decorativo com aria-hidden="true") -->
      <main
        class="rounded-lg border border-amber-default/60 bg-asphalt-surface p-5 shadow-2xl sm:p-8"
      >
        <AppRoadDivider class="mb-4 sm:mb-6" />
        <slot />
      </main>
      <p class="text-center font-mono text-[11px] text-highway-muted">
        Telemetria Rodoviária • Sessão Criptografada
      </p>
    </div>
  </div>
</template>
```

### 4.2 `app/pages/login.vue` _(Dona: `03-login`)_

- **Papel:** Página de composição do formulário de autenticação de motoristas.
- **Composables consumidos:** `useRoute()`, `useAuthSession()` (`login`, `extractAuthErrorMessage`) e `useNetworkStatus()` (`isOnline`, proveniente de `02-offline-sincronizacao.md`).
- **Mudanças responsivas e offline sem quebrar desktop:**
  1. Preservar `definePageMeta({ layout: 'auth' })`, `useHead({ title: 'Entrar | Estrada+' })` e todos os `data-testid` atuais (`screen-login`, `login-reset-success-alert`, `login-error-alert`, `login-email-input`, `login-password-input`, `login-submit-btn`, `forgot-password-link`).
  2. Adicionar `UAlert` `data-testid="login-offline-alert"` exibido quando `!isOnline` (cor `warning`, ícone `i-lucide-cloud-off`).
  3. Configurar inputs com `:ui="{ base: 'min-h-12 text-base sm:min-h-11 sm:text-sm' }"` (verificado no schema de slots `.nuxt/ui/input.ts`) + atributos de teclado móvel no campo de e-mail (`inputmode="email"`, `autocapitalize="none"`, `spellcheck="false"`).
  4. Configurar CTA `login-submit-btn` com `:disabled="!isOnline || isSubmitting"` e classes `h-14 text-base font-display font-semibold tracking-wider uppercase sm:h-11 sm:text-sm`.
  5. Ampliar área de toque do `NuxtLink` `forgot-password-link` com `inline-flex min-h-11 items-center justify-center px-3 font-mono text-xs text-amber-default underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default`.

```vue
<!-- Trecho ilustrativo de ergonomia mobile e alerta offline em app/pages/login.vue -->
<UAlert
  v-if="!isOnline"
  color="warning"
  variant="subtle"
  icon="i-lucide-cloud-off"
  data-testid="login-offline-alert"
  title="Sem conexão com a internet"
  description="Para entrar na sua conta pela primeira vez ou após sair, conecte-se a uma rede."
/>

<UInput
  v-model="formState.email"
  type="email"
  inputmode="email"
  autocapitalize="none"
  spellcheck="false"
  autocomplete="email"
  placeholder="motorista@estrada.com.br"
  icon="i-lucide-mail"
  size="lg"
  :ui="{ base: 'min-h-12 text-base sm:min-h-11 sm:text-sm' }"
  class="w-full"
  data-testid="login-email-input"
/>

<UButton
  type="submit"
  block
  size="lg"
  color="primary"
  :loading="isSubmitting"
  :disabled="!isOnline"
  label="Entrar no Painel"
  data-testid="login-submit-btn"
  class="h-14 font-display text-base font-semibold tracking-wider uppercase sm:h-11 sm:text-sm"
/>
```

### 4.3 Artefatos de Outras Specs Referenciados (Apenas Consumo)

- **`AppRoadDivider.vue` (Dona: `01-fundacao-responsiva.md`):** Componente puramente visual reutilizado em `auth.vue` sem alteração de props (`subtle?: boolean`).
- **`useNetworkStatus.ts`, `useAuthSession.ts` e `app/middleware/auth.global.ts` (Dona: `02-offline-sincronizacao.md`):** Fornecem detecção singleton de rede (`isOnline`), persistência de `sessionSnapshot` no IndexedDB e redirecionamento offline de usuário já autenticado.

---

## 5. Estados

| Estado                             | Condição de Disparo                                                                                                          | Comportamento Visual e Funcional em `/login`                                                                                                                                                                                                     |
| :--------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vazio / Inicial**                | Acesso padrão em `/login` sem sessão ativa e com rede disponível (`isOnline === true`).                                      | Campos `email` e `password` vazios; nenhum `UAlert` visível (exceto `login-reset-success-alert` se `?reset=success`); botão `Entrar no Painel` habilitado; sem `autofocus`.                                                                      |
| **Sucesso Pós-Redefinição**        | Query param `?reset=success` presente na rota.                                                                               | Exibe `login-reset-success-alert` (`color="success"`, título `"Senha redefinida com sucesso"`) acima do formulário, antes do preenchimento.                                                                                                      |
| **Loading**                        | Envio válido em andamento (`isSubmitting === true`).                                                                         | `login-submit-btn` exibe spinner (`:loading="isSubmitting"`) e bloqueia reenvio duplo; mensagem de erro anterior é limpa ao iniciar a tentativa.                                                                                                 |
| **Erro de Validação (Zod)**        | Submissão com e-mail inválido ou senha `< 8` caracteres.                                                                     | `UForm` (`loginSchema`) bloqueia requisição HTTP e exibe mensagem em `pt-BR` diretamente no `UFormField` correspondente; nenhuma tentativa é enviada ao rate limiter.                                                                            |
| **Erro HTTP (`401` / `429`)**      | Credenciais inválidas (`401`) ou bloqueio após 5 falhas consecutivas (`429`).                                                | Exibe `login-error-alert` (`color="error"`) com a mensagem do servidor (`"E-mail ou senha inválidos."` ou `"Muitas tentativas de login..."`) extraída por `extractAuthErrorMessage`.                                                             |
| **Erro de Queda de Rede no Envio** | Usuário clicou em enviar no instante em que perdeu conexão (`FetchError` sem `statusCode` ou `!isOnline`).                   | **Nunca** exibir `"Verifique suas credenciais."`; exibir aviso claro de conexão (`"Sem conexão com a internet. Verifique seu sinal e tente novamente."`) em `login-error-alert` / `login-offline-alert`.                                         |
| **Offline (Sem Sessão)**           | `!isOnline` em `/login` e sem `sessionSnapshot` válido.                                                                      | Exibe `login-offline-alert` (`color="warning"`) explicando que login inicial requer internet; `login-submit-btn` fica desabilitado (`:disabled="!isOnline"`). Ao restabelecer conexão, alerta some e botão reabilita automaticamente.            |
| **Offline (Sessão Prévia Ativa)**  | Usuário já autenticado previamente (com `sessionSnapshot` gravado no IndexedDB) abre o app sem rede ou navega para `/login`. | `useAuthSession.fetchSession()` restaura `user.value` via `sessionSnapshot` em erro de rede; `auth.global.ts` redireciona `/login` → `/` garantindo acesso imediato às telas operacionais offline (conforme `02-offline-sincronizacao.md` §9.1). |
| **Pendente de Sincronização**      | Sessão expirou (`401` real no servidor) enquanto existem itens `pendente`/`erro` de Viagens ou Despesas na outbox local.     | `/login` realiza login normalmente sem exibir fila na tela pública; após autenticar com o mesmo `driverId`, a drenagem da outbox é retomada automaticamente em segundo plano (`02-offline-sincronizacao.md`).                                    |
| **Conflito**                       | Não aplicável à tela `/login`.                                                                                               | Resolução manual de conflitos (`409 Conflict`) ocorre exclusivamente no card `OfflineSyncCard.vue` em `/settings` (spec `09-configuracoes.md`).                                                                                                  |

---

## 6. Formulários e Offline

### 6.1 Campos e Schema Zod (`shared/schemas/auth.schema.ts`)

| Campo (`name`) | Rótulo UI          | Regra Zod (`loginSchema`)                                                              | Atributos HTML / Mobile                                                                                                                                 |
| :------------- | :----------------- | :------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `email`        | `E-mail de Acesso` | `string().trim().toLowerCase().pipe(z.email('Informe um endereço de e-mail válido.'))` | `type="email"`, `inputmode="email"`, `autocapitalize="none"`, `spellcheck="false"`, `autocomplete="email"`, `min-h-12 text-base sm:min-h-11 sm:text-sm` |
| `password`     | `Senha`            | `string({ error: 'A senha é obrigatória.' }).min(8, '...').max(128, '...')`            | `type="password"`, `autocomplete="current-password"`, `min-h-12 text-base sm:min-h-11 sm:text-sm`                                                       |

- `login.vue` continua importando `loginSchema` e `LoginInput` diretamente de `#shared/schemas/auth.schema`, respeitando a regra de proibir `z.object(` em `app/` (Gate G8 / ESLint).

### 6.2 Política Offline e Sessão

1. **Bloqueio de novo login sem rede:** Autenticação de credenciais exige verificação criptográfica (`scrypt`) no servidor (`POST /api/auth/login`, estratégia `NetworkOnly` no Workbox conforme `02-offline-sincronizacao.md` §1.2) e emissão do cookie selado `httpOnly` (`nuxt-session`, `SESSION_MAX_AGE_SECONDS = 604.800`s / 7 dias em `server/utils/session.ts`). Portanto, **não há fila offline (outbox) para login**: sem conexão, `/login` exibe `login-offline-alert` e bloqueia a submissão.
2. **Guarda defensiva no submit:** Caso o evento `online` oscile no instante do clique, `handleSubmit` valida `if (!isOnline.value)` antes de chamar `login(event.data)`, mantendo `errorMessage` informativo sem consumir tentativa no rate limiter.
3. **Preservação de acesso quando já autenticado e offline:**
   - Após login bem-sucedido online, `useAuthSession.login()` persiste `sessionSnapshot` (`SessionUser` sem senha nem token) no IndexedDB (`estrada-mais-offline`).
   - Em aberturas subsequentes offline, `auth.global.ts` + `useAuthSession.fetchSession()` preservam o acesso às rotas operacionais (`/`, `/trips`, `/expenses`, `/settings`, `/reports/print`) usando o `sessionSnapshot`, evitando expulsão indevida para `/login`.
4. **Correção necessária no tratamento de erro de rede em `useAuthSession.ts` (coordenado com `02`):** Hoje, um `FetchError` de rede cujo `.message` inicia com `[POST]` faz `extractAuthErrorMessage` descartar a string e retornar o fallback genérico `'Não foi possível entrar. Verifique suas credenciais.'`. Durante a execução de `02` + `03`, o fallback para erro sem `statusCode` deve informar indisponibilidade de rede, não credenciais inválidas.

---

## 7. Biometria

### 7.1 Ocorrências Mapeadas no Protótipo e Código Atual

1. **`estrada-plus-prototype.html` `L593–596` (Tela 2 `renderLogin`):** Botão secundário `"Entrar rapidamente com Biometria"` com ícone de impressão digital chamando `switchScreen('biometrics')`.
2. **`estrada-plus-prototype.html` `L603–648` (Tela 3 `renderBiometrics`):** Tela completa `"Desbloqueio Rápido"` (`"Toque com uma só mão para abrir no posto"`), gráfico pulsante de digital, card de motorista em cache (`Carlos Alberto Silva • Scania R450 6x2 • BRA2E19`), botão `"Confirmar Biometria"` (`h-14`) e link `"Usar senha numérica em vez disso"`.
3. **Código atual (`login.vue` e `auth.vue`):** Não possui nenhum elemento biométrico implementado. _(A única menção restante no sistema é `settings-biometric-note` em `SecurityCredentialsForm.vue`, cuja remoção é tratada em [`09-configuracoes.md`](./09-configuracoes.md))._

### 7.2 Decisão Adotada e Comportamento Equivalente

- **Decisão definitiva:** Ambas as ocorrências do protótipo (`L593–596` e `L603–648`) ficam **permanentemente removidas e fora de implementação**, por se tratar de aplicação web responsiva/PWA (não aplicativo nativo iOS/Android com Keychain/Keystore dedicado).
- **Comportamento equivalente no Estrada+ Web:**
  - Acesso padrão único com **E-mail de Acesso + Senha** (`login.vue` + `loginSchema`).
  - Sessão persistida no navegador pelo cookie selado `nuxt-session` (`Max-Age` de 7 dias) somado ao `sessionSnapshot` em IndexedDB (`02-offline-sincronizacao.md`), permitindo que o motorista abra o app instalado (PWA) no posto ou na rodovia — inclusive offline — sem digitar senha novamente até expiração ou clique explícito em `"Desconectar"`.

---

## 8. Acessibilidade e Desempenho

- **Hierarquia semântica:** `<main>` único em `auth.vue`, `<h1>` único (`Entrar no Painel`) em `login.vue`, labels associadas pelo `UFormField` ao controle interno (`vuejs-accessibility`).
- **Prevenção de zoom automático no iOS Safari:** Inputs configurados com `text-base sm:text-sm` garantindo `font-size: 16px` em `< 640px`.
- **Alvos de toque (`>= 44×44 px`):**
  - Inputs `login-email-input` e `login-password-input`: `min-h-12` (`48px` mobile).
  - CTA `login-submit-btn`: `h-14` (`56px` mobile) e `sm:h-11` (`44px` tablet/desktop).
  - Link `forgot-password-link`: `min-h-11` (`44px`) com área clicável expandida (`inline-flex items-center px-3`).
- **Foco e navegação por teclado:** Ordem sequencial natural (`email` → `password` → `Entrar no Painel` → `Esqueceu sua senha?`), sem `autofocus` (que abriria o teclado virtual abruptamente ao abrir a tela no celular e violaria `vuejs-accessibility/no-autofocus`). Foco visível com `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default`.
- **Contraste e ícones:** Textos `#ffffff`/`#f3f4f6` e `#9ca3af` sobre `#1d1d20` (`asphalt-surface`) e `#141416` (`asphalt-bg`), e texto `#141416` sobre `#ffb400` (`amber-default`) no CTA com contraste `>= 4.5:1`. Ícone decorativo de caminhão no cabeçalho de `auth.vue` recebe `aria-hidden="true"`.
- **Desempenho e Hidratação SSR/CSR:**
  - Zero uso de `window.innerWidth`, `matchMedia` ou `navigator.onLine` durante a renderização inicial SSR; `useNetworkStatus` inicia `isOnline = ref(true)` no SSR e atualiza somente em `onMounted`, garantindo ausência total de _hydration mismatch_.
  - Zero imagens raster ou listas pesadas em `/login` (apenas ícones vetoriais Lucide e `AppRoadDivider` em CSS puro).

---

## 9. Estratégia de Testes

### 9.1 Testes de Componente / Nuxt (`test/nuxt/auth-pages.spec.ts` e `test/nuxt/offline-auth.spec.ts`)

1. **Preservação em `test/nuxt/auth-pages.spec.ts`:**
   - Manter 100% dos testes atuais de `AuthLayout` (`auth-layout`, marca `ESTRADA`, slot), `login.vue` (banner `?reset=success`, validação `loginSchema`, erros `401` e `429`, login bem-sucedido) e `auth.global.ts`.
   - Adicionar casos para:
     - Renderização de `login-offline-alert` e atributo `disabled` em `login-submit-btn` quando `useNetworkStatus().isOnline` for `false`, com remoção do alerta ao restaurar `isOnline = true`.
     - Submissão com erro de rede (`FetchError` sem `statusCode`) exibindo mensagem de conexão em vez de `"E-mail ou senha inválidos."` / `"Verifique suas credenciais."`.
     - Verificação de presença das classes responsivas críticas em `auth.vue` (`min-h-dvh`, `pt-safe`, `pb-safe`) e `login.vue` (`min-h-12`, `text-base`, `h-14`, `min-h-11`).
2. **Sessão offline em `test/nuxt/offline-auth.spec.ts` (integrado à spec `02`):**
   - Motorista sem sessão e offline permanecendo em `/login` (sem loop de redirecionamento).
   - Motorista com `sessionSnapshot` válido e offline sendo redirecionado por `auth.global.ts` de `/login` para `/`.

### 9.2 Testes E2E Playwright (`test/e2e/auth.spec.ts`)

Executar os cenários de login tanto em viewport **Desktop (`1280×800`)** quanto em **Mobile (`390×844`)**, além de verificação de largura mínima **`320×568`**:

1. **Verificações visuais e de ergonomia por viewport (`390×844` e `320×568`):**
   - Garantir `document.documentElement.scrollWidth <= document.documentElement.clientWidth` (zero overflow horizontal).
   - Validar via `boundingBox()` que `login-email-input` e `login-password-input` têm `height >= 48`, `login-submit-btn` tem `height >= 56` e `forgot-password-link` tem `height >= 44`.
   - Validar via `getComputedStyle()` que os inputs possuem `fontSize >= 16px` no viewport `390×844` (prevenção de auto-zoom iOS).
   - Validar visibilidade integral do `auth-layout` e ausência de qualquer botão ou texto biométrico na página.
2. **Cenários offline/online (`context.setOffline(true/false)`):**
   - **Sem sessão + offline em `/login`:** `login-offline-alert` visível, `login-submit-btn` desabilitado; ao executar `context.setOffline(false)`, alerta desaparece e o login válido conclui redirecionamento para `/`.
   - **Autenticado + offline (cold reload / retorno a `/login`):** após login online, ativar `setOffline(true)`, navegar para `/login` ou recarregar `/` e confirmar permanência autenticada na rota operacional via `sessionSnapshot` sem expulsão para `/login`.
3. **Regressão desktop (`1280×800`):**
   - Todos os testes existentes em `test/e2e/auth.spec.ts` (redirecionamento, login válido, logout, rate limit 429 após 5 tentativas, fluxo `forgot-password-link` → `/forgot-password` e retorno `?reset=success`) devem continuar passando sem alteração de seletores.

---

## 10. Gates da CONSTITUTION Aplicáveis

|     Gate      | Comando / Mecanismo                        | Exigência para `03-login.md`                                                                                                                                                                             |
| :-----------: | :----------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|    **G1**     | `npm run format:check`                     | Formatação Prettier 100% aderente em `app/layouts/auth.vue` e `app/pages/login.vue`.                                                                                                                     |
|    **G2**     | `npm run lint`                             | Zero erros e zero warnings (`--max-warnings 0`); validação de classes em `main.css` (`better-tailwindcss` para `pt-safe`/`pb-safe`/`px-safe`), acessibilidade (`vuejs-accessibility`) e sem `autofocus`. |
|    **G3**     | `npm run typecheck`                        | `nuxt typecheck` (`strict: true`, `exactOptionalPropertyTypes: true`) com 0 erros.                                                                                                                       |
|    **G4**     | Regras ESLint §4.1                         | `auth.vue` (~`46` linhas `<= 250`) e `login.vue` (~`150` linhas `<= 250`); funções `<= 50` linhas; complexidade ciclomática `<= 10`.                                                                     |
|    **G5**     | `npm run dup:check`                        | `jscpd <= 3%`; evitar copiar blocos grandes de alerta offline entre `03`, `04` e `05`.                                                                                                                   |
|    **G6**     | `npm run unused:check`                     | `knip` sem exports ou imports ociosos.                                                                                                                                                                   |
|  **G7 / G8**  | `npm run deps:check` & `npm run test:arch` | `auth.vue` sem chamadas HTTP/Fetch; `login.vue` sem `z.object(` direto (importa `loginSchema` de `#shared/schemas/auth.schema`).                                                                         |
|    **G9**     | `npm run test:coverage`                    | Cobertura `>= 90%` em linhas e branches adicionadas/alteradas; todos os testes em `test/nuxt/auth-pages.spec.ts` passando.                                                                               |
|    **G10**    | `npm run build`                            | Build de produção Nuxt 4 sem erros.                                                                                                                                                                      |
| **G11 / G12** | `npm run audit:check` & `secrets:check`    | Zero vulnerabilidades `high`/`critical` e zero segredos/tokens hardcoded nos testes ou código.                                                                                                           |
|    **G13**    | `npm run test:e2e`                         | `test/e2e/auth.spec.ts` 100% verde em `390×844` e `1280×800` (incluindo cenários offline).                                                                                                               |
|    **G14**    | `npm run test:load:smoke`                  | Não aplicável a mudanças visuais isoladas em `auth.vue`/`login.vue`; obrigatório apenas se alterações em `useAuthSession.ts` / `auth.global.ts` (spec `02`) afetarem o throughput de rotas SSR.          |

---

## 11. Critérios de Aceite, Dependências e Pontos em Aberto

### Checklist de Aceite

- [ ] `app/layouts/auth.vue` usa `min-h-dvh`, `pt-safe`, `pb-safe`, `px-safe` e padding responsivo (`p-5 sm:p-8`), preservando `data-testid="auth-layout"` e layout desktop intacto.
- [ ] `app/pages/login.vue` preserva todos os `data-testid` atuais (`screen-login`, `login-reset-success-alert`, `login-error-alert`, `login-email-input`, `login-password-input`, `login-submit-btn`, `forgot-password-link`).
- [ ] Inputs em `/login` possuem `min-h-12` e `text-base sm:text-sm` (zero zoom automático no iOS Safari).
- [ ] CTA `Entrar no Painel` atinge `h-14` (`56px`) no mobile e `sm:h-11` (`44px`) a partir de `sm`.
- [ ] Link `Esqueceu sua senha?` atinge área de toque `>= 44×44 px` (`min-h-11`).
- [ ] Zero overflow horizontal nas larguras `320px`, `390px`, `768px`, `1024px` e `1280px`, inclusive com teclado virtual ou em modo paisagem.
- [ ] Nenhuma referência, rota ou botão de biometria é renderizado em `/login`.
- [ ] Quando offline e sem sessão em `/login`, `login-offline-alert` é exibido de forma clara e o envio é bloqueado preventivamente; ao voltar online, o alerta desaparece automaticamente.
- [ ] Quando já autenticado previamente (`sessionSnapshot`) e offline, `auth.global.ts` + `useAuthSession.ts` redirecionam `/login` → `/` preservando acesso operacional.
- [ ] Testes `test/nuxt/auth-pages.spec.ts` e `test/e2e/auth.spec.ts` (viewports `390×844` e `1280×800`) 100% aprovados.

### Dependências de Outras Specs

- **`01-fundacao-responsiva.md`:** Define `@utility pt-safe`, `pb-safe` e `px-safe` em `app/assets/css/main.css` e meta `viewport-fit=cover` + `format-detection` em `nuxt.config.ts`.
- **`02-offline-sincronizacao.md`:** Entrega `useNetworkStatus.ts`, persistência de `sessionSnapshot` no IndexedDB, tratamento de erro de rede em `useAuthSession.ts` / `auth.global.ts` e configuração PWA (`@vite-pwa/nuxt`).
- **`04-forgot-password.md` e `05-reset-password.md`:** Consomem diretamente a evolução de `app/layouts/auth.vue` definida nesta spec.

### Pontos em Aberto

1. **Padronização de mensagem de erro de rede:** Confirmar na implementação da spec `02` se `extractAuthErrorMessage` (`useAuthSession.ts`) passará a detectar `FetchError` sem `statusCode` (retornando mensagem padrão de falha de conexão) ou se `login.vue`, `forgot-password.vue` e `reset-password.vue` farão checagem complementar com `!isOnline.value`.
2. **Botão desabilitado vs interceptação no submit offline:** Validar na revisão final de UX se manter `:disabled="!isOnline"` no `login-submit-btn` (recomendado por clareza visual imediata) atende aos testes E2E planejados ou se algum fluxo requer acionamento do botão exibindo toast/alerta de erro de rede.

---

## 12. Sugestões Futuras (Fora de Escopo)

Os elementos abaixo aparecem em `estrada-plus-prototype.html` (`L560–583`), mas ficam **deliberadamente fora do escopo atual** por não possuírem respaldo em `shared/schemas/auth.schema.ts`, no banco SQLite (`drivers`) nem nos endpoints de `server/api/auth/`:

1. **Aba `Criar Conta` (`L560–563`):** Fluxo de autocadastro público de novos motoristas (atualmente o sistema opera com contas provisionadas e sem endpoint de signup).
2. **Login por `CPF` (`L568–570`):** Identificador `"CPF ou E-mail"`; o contrato atual autentica exclusivamente por `email` normalizado (`loginSchema`).
3. **Checkbox `"Lembrar neste tacógrafo/aparelho"` (`L580–583`):** Seleção manual de persistência; o sistema já adota sessão contínua de 7 dias (`SESSION_MAX_AGE_SECONDS`) combinada com `sessionSnapshot` offline.
4. **Alternância de visualização de senha (ícone "mostrar/ocultar senha"):** Não consta no protótipo nem no código atual; pode ser adicionada futuramente como melhoria ergonômica de campo sem alterar schemas.
