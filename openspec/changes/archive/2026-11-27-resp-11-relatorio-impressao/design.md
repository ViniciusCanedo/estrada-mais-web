# Design: Relatório de Impressão Responsivo (Spec 11)

- `usePrintReport` lê `readCache` de `dashboard` (`month`), `trips` (`${month}:month`) e `expenses` (`${month}:todas`) no `onMounted` para garantir emissão de relatório mesmo offline.
- `PrintReportTables.vue` preserva todos os `data-testid` (`print-trips-section`, `print-trips-table`, `print-expenses-section`, `print-expenses-table`) dentro de `.report-preview-frame` com `overflow-x-auto print:overflow-visible`.
