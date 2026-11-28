## ADDED Requirements

### Requirement: Redefinição de senha responsiva e offline-aware (RN-RESP-AUTH-03)

A página `app/pages/reset-password.vue` SHALL aplicar `min-h-12` e `text-base sm:text-sm` nos inputs de senha, `min-h-12` no botão `Redefinir Senha`, `min-h-11` no link `Solicitar novo link de recuperação` e exibir alerta offline quando `!isOnline`, bloqueando o envio enquanto offline.

#### Scenario: Redefinição de senha em viewport mobile e offline

- **WHEN** `/reset-password` é acessada em viewport `375px` ou sem conexão
- **THEN** os campos e ações mantêm `min-h-12`/`min-h-11` sem overflow horizontal e exibem alerta offline bloqueando o envio sem rede
