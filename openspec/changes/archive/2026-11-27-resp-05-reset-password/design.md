# Design: Reset Password Responsivo (Spec 05)

- Reutiliza `useNetworkStatus().isOnline` para exibir alerta offline em `pt-BR` e impedir submissão sem rede, mantendo intacta a detecção de `hasMissingToken`.
