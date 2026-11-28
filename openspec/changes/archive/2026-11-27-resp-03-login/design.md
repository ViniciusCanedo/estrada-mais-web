# Design: Login e Auth Layout Responsivo (Spec 03)

- `auth.vue` usa `min-h-dvh` e `justify-start sm:justify-center` para que o formulário permaneça visível acima do teclado virtual em telas pequenas.
- `login.vue` reutiliza `useNetworkStatus().isOnline` para exibir alerta preventivo em `pt-BR` e impedir tentativa de login sem rede, mantendo todos os `data-testid` existentes (`screen-login`, `login-email-input`, `login-password-input`, `login-submit-btn`, `forgot-password-link`).
