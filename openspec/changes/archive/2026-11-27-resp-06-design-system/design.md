# Design: Design System Responsivo (Spec 06)

- Todos os exemplos permanecem estritamente dev-only (`import.meta.dev` guard já existente em `design-system.vue`).
- Reutiliza `AppResponsiveOverlay` e `ItemSyncBadge` diretamente em `FormInputsSection.vue` sem duplicar markup.
- Mantém limites `max-lines` (`<= 250` linhas por `.vue`).
