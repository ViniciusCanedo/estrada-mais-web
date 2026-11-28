# Proposal: Design System Responsivo e Novos Primitivos (Spec 06)

## Why

A página interna `/design-system` precisa refletir a nova fundação responsiva (Spec 01) e os primitivos de sincronização offline (Spec 02), além de eliminar textos e grids que quebravam ou apertavam em viewports mobile (`375px`).

## What Changes

- `app/pages/design-system.vue`: tipografia responsiva (`text-2xl sm:text-3xl lg:text-4xl`), espaçamento progressivo (`space-y-8 sm:space-y-12`).
- `app/components/design-system/ColorPaletteSection.vue`: adição do token `--surface-elevated` (`bg-asphalt-elevated`) e grid `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.
- `app/components/design-system/TypographySection.vue`: cabeçalhos de seção empilháveis em mobile (`flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between`) e `break-words`.
- `app/components/design-system/FormInputsSection.vue`: adição de demonstração interativa de `<AppResponsiveOverlay>` e `<ItemSyncBadge>` (`pendente`, `sincronizando`, `conflito`, `erro`), com grid `grid-cols-1 md:grid-cols-2`.
- `app/components/design-system/ButtonMatrixSection.vue`: padding `p-4 sm:p-6`, alvos táteis `min-h-11` e `flex-wrap`.
