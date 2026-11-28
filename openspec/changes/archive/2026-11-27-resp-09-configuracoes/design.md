# Design: Configurações Responsivas e Sync Offline (Spec 09)

- `useDriverSettings.ts` armazena `DriverSettingsResponse` em `readCache` (`settings`, `'current'`) quando carregado ou salvo com sucesso, servindo o snapshot como fallback offline.
- `OfflineSyncStatusCard.vue` consome `useNetworkStatus()`, `useOfflineOutbox()` e `useAuthSession()` e expõe `id="offline-sync"` para navegação direta via `AppSidebar` / `AppMobileTopBar`.
- `SecurityCredentialsForm.vue` desabilita submissão quando `!isOnline` para evitar falhas opacas de alteração de senha/e-mail sem conexão.
