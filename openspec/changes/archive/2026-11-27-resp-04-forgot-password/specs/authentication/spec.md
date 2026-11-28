## ADDED Requirements

### Requirement: Recuperação de senha responsiva e offline-aware (RN-RESP-AUTH-02)

A página `app/pages/forgot-password.vue` SHALL aplicar alvos táteis `min-h-12` no campo de e-mail e no botão de envio, `min-h-11` no link `Voltar para o login`, tipografia `text-base sm:text-sm` no `<input>` e exibir alerta offline quando `!isOnline`, desabilitando o envio sem conexão.

#### Scenario: Solicitação de recuperação em mobile e offline

- **WHEN** `/forgot-password` é acessada em viewport mobile ou offline
- **THEN** os controles respeitam `min-h-12`/`min-h-11` sem overflow horizontal e o envio fica bloqueado com aviso em `pt-BR` quando offline
