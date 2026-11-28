# Proposal: Relatório Contábil de Impressão Responsivo e Offline-Ready (Spec 11)

## Why

A página `/reports/print` precisa oferecer boa visualização em tela mobile (`375px`) com barra de ações tátil (`min-h-11`), aviso de rolagem horizontal para pré-visualização das tabelas A4 (`.report-preview-frame`), fallback offline via `readCache` e preservação integral do layout A4 em `@media print`.

## What Changes

- `app/composables/useDashboard.ts` (`usePrintReport`): fallback offline via IndexedDB `readCache` (`dashboard`, `trips`, `expenses`).
- `app/layouts/print.vue`: padding responsivo (`p-4 sm:p-6 md:p-10 print:p-0`).
- `app/components/reports/PrintReportTables.vue` & `app/pages/reports/print.vue`: extração das tabelas A4 para manter `.vue <= 250` linhas, toolbar empilhável em mobile (`min-h-11`), aviso `sm:hidden print:hidden` e container `.report-preview-frame` (`overflow-x-auto`).
