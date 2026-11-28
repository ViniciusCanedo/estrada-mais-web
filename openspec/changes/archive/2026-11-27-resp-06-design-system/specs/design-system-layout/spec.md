## ADDED Requirements

### Requirement: Vitrine responsiva do Design System e novos primitivos

A página de referência `/design-system` (em ambiente dev) MUST adaptar tipografia, grids e espaçamentos para viewports mobile e exibir os tokens e primitivos adicionados pela fundação responsiva e offline-first.

#### Scenario: Renderização em viewport mobile sem overflow horizontal

- **WHEN** `/design-system` é renderizada em viewport `375px`
- **THEN** as seções de paleta, tipografia, formulários, botões, `<AppResponsiveOverlay>` e `<ItemSyncBadge>` empilham sem overflow horizontal e com alvos táteis `min-h-11`
