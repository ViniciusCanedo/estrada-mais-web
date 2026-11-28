## ADDED Requirements

### Requirement: Configurações responsivas, cache offline e painel `#offline-sync` (RN-RESP-SET-01)

A página `/settings` e seus cartões SHALL adaptar espaçamentos (`p-4 sm:p-6`), botões (`min-h-11 w-full sm:w-auto`) e entradas (`min-h-11 text-base sm:text-sm`) para mobile. `useDriverSettings.ts` MUST salvar e restaurar `settings` via `readCache` quando offline, `SecurityCredentialsForm.vue` MUST bloquear alteração de credenciais quando `!isOnline`, e `OfflineSyncStatusCard.vue` (`#offline-sync`) MUST exibir estado da outbox com ações de sincronização manual e resolução de conflitos.

#### Scenario: Consulta de configurações e gestão da outbox em mobile/offline

- **WHEN** o motorista abre `/settings#offline-sync` em mobile (`375px`) ou offline
- **THEN** o perfil e metas em cache são exibidos sem erro, a alteração de senha mostra aviso offline e `#offline-sync` lista pendências/conflitos com alvos táteis `min-h-11`
