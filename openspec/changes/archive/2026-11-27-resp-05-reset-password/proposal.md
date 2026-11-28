# Proposal: Redefinição de Senha Responsiva e Offline-Aware (Spec 05)

## Why

A página `/reset-password` precisa de alvos táteis `min-h-12`/`min-h-11`, prevenção de zoom automático no iOS (`text-base sm:text-sm`) e bloqueio preventivo com alerta claro quando o motorista estiver offline.

## What Changes

- `app/pages/reset-password.vue`: título `text-xl sm:text-2xl`, inputs de senha e botão `size="xl"` (`min-h-12`), link `request-new-link` com `min-h-11`, alerta offline quando `!isOnline` desabilitando o botão de envio.
