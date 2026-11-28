## ADDED Requirements

### Requirement: Relatório contábil A4 com pré-visualização mobile e fallback offline (RN-RESP-PRINT-01)

A página `/reports/print` e o layout `print.vue` SHALL manter folha A4 limpa em `@media print`, aplicar barra de ações tátil (`min-h-11`) e `.report-preview-frame` (`overflow-x-auto print:overflow-visible`) com orientação de rolagem em `sm:hidden print:hidden` na tela mobile, e restaurar dados de `readCache` em `usePrintReport` quando offline.

#### Scenario: Pré-visualização mobile e impressão A4 offline

- **WHEN** `/reports/print` é aberta em viewport `375px` ou offline após visita prévia
- **THEN** a barra de ações e as tabelas renderizam sem overflow da página usando `.report-preview-frame`, preservando o formato A4 em `@media print`
