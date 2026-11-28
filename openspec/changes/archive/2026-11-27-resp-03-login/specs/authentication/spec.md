## ADDED Requirements

### Requirement: Layout de autenticação e página de login responsivos e offline-aware (RN-RESP-AUTH-01)

O layout `app/layouts/auth.vue` SHALL utilizar `min-h-dvh`, `justify-start sm:justify-center` e `pt-safe pb-safe`, com card `p-5 sm:p-8`. A página `app/pages/login.vue` MUST aplicar alvos táteis `min-h-12` nos campos e botão de entrada, `min-h-11` no link de recuperação de senha e exibir alerta em `pt-BR` quando `!isOnline`, bloqueando o envio enquanto offline.

#### Scenario: Login em viewport mobile e comportamento offline

- **WHEN** `/login` é aberta em viewport `375px` ou com `isOnline === false`
- **THEN** o formulário permanece acessível sem overflow horizontal, com inputs `min-h-12` e aviso offline visível impedindo submissão sem rede
