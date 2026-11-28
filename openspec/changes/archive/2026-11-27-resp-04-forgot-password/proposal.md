# Proposal: Recuperação de Senha Responsiva e Offline-Aware (Spec 04)

## Why

A página `/forgot-password` precisa de alvos táteis mobile (`min-h-12`, `min-h-11`), prevenção de zoom iOS (`text-base sm:text-sm`) e aviso claro quando o motorista estiver offline.

## What Changes

- `app/pages/forgot-password.vue`: título `text-xl sm:text-2xl`, input e botão `size="xl"` (`min-h-12`), link `back-to-login-link` com `min-h-11`, alerta offline quando `!isOnline` bloqueando submissão sem rede.
