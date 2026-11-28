# Proposal: Autenticação e Layout Auth Responsivos (Spec 03 — Login)

## Why

A tela `/login` e seu layout compartilhado `auth.vue` precisam acomodar teclados virtuais mobile sem cortar conteúdo (`min-h-dvh`, `justify-start sm:justify-center`), aplicar safe areas, prevenir zoom automático no iOS (`text-base` em inputs) e orientar o motorista quando estiver sem conexão.

## What Changes

- `app/layouts/auth.vue`: `min-h-dvh`, `justify-start sm:justify-center`, `pt-safe pb-safe`, espaçamento compacto em mobile (`p-5 sm:p-8`).
- `app/pages/login.vue`: alvos táteis `min-h-12` nos inputs e botão principal, `min-h-11` no link de recuperação, alerta offline (`!isOnline`) desabilitando submissão sem rede.
