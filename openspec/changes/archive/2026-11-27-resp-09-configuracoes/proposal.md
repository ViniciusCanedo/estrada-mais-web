# Proposal: Configurações Responsivas e Gestão de Sincronização Offline (Spec 09)

## Why

A página `/settings` precisa de ergonomia tátil mobile (`p-4 sm:p-6`, `min-h-11` em botões e links, `text-base sm:text-sm` nos inputs), leitura em cache offline (`readCache` `'settings'`), bloqueio preventivo de mutações que exigem rede (como troca de credenciais/senha offline) e o painel `#offline-sync` para inspecionar e resolver pendências/conflitos da outbox.

## What Changes

- `app/composables/useDriverSettings.ts`: persistência em `readCache` (`settings`) e fallback offline.
- `app/components/settings/OfflineSyncStatusCard.vue`: seção `#offline-sync` com status da rede, fila pendente/erro/conflito e ações de reenvio/resolução.
- `app/pages/settings.vue`, `DriverProfileForm.vue`, `SecurityCredentialsForm.vue`, `TelemetryTargetsCard.vue`, `AccountingExportCard.vue`: layout responsivo, alvos táteis `min-h-11` e proteção offline.
