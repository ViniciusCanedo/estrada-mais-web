<template>
  <section class="space-y-4">
    <h2 class="flex items-center gap-2 font-display text-xl tracking-wider text-white uppercase">
      <span class="inline-block size-3 bg-white" aria-hidden="true" />
      <span>2. Hierarquia Tipográfica</span>
    </h2>

    <div class="space-y-6 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 sm:p-6">
      <div class="space-y-2">
        <div
          class="flex flex-col gap-1 border-b border-asphalt-border pb-1 font-mono text-xs text-highway-muted sm:flex-row sm:items-baseline sm:justify-between"
        >
          <span>DISPLAY STACK (OSWALD / CONDENSED SANS)</span>
          <span>Cabeçalhos, Marcadores de Título e Logotipo</span>
        </div>
        <p
          class="font-display text-2xl font-bold tracking-wide wrap-break-word text-white uppercase sm:text-4xl"
        >
          CUSTO OPERACIONAL TOTAL: R$ 4,82 / KM
        </p>
        <p
          class="font-display text-xl font-semibold tracking-wide wrap-break-word text-amber-default uppercase sm:text-2xl"
        >
          RELATÓRIO MENSAL TELEMETRIA PESADA
        </p>
        <p
          class="font-display text-base font-medium tracking-wider wrap-break-word text-highway-muted uppercase sm:text-lg"
        >
          ROTA REGULAR SANTOS &rarr; RONDONÓPOLIS
        </p>
      </div>

      <div class="space-y-2">
        <div
          class="flex flex-col gap-1 border-b border-asphalt-border pb-1 font-mono text-xs text-highway-muted sm:flex-row sm:items-baseline sm:justify-between"
        >
          <span>BODY STACK (INTER / HIGH-LEGIBILITY SANS)</span>
          <span>Textos de interface, formulários, tabelas e avisos</span>
        </div>
        <p class="font-body text-sm/relaxed wrap-break-word text-highway-fg">
          Os valores calculados representam a média ponderada entre o consumo volumétrico de diesel
          S10 em praças de abastecimento conveniadas e a despesa de pedágio em eixos suspensos
          conforme legislação ANTT.
        </p>
      </div>

      <div class="space-y-2">
        <div
          class="flex flex-col gap-1 border-b border-asphalt-border pb-1 font-mono text-xs text-highway-muted sm:flex-row sm:items-baseline sm:justify-between"
        >
          <span>MONOSPACE INSTRUMENT STACK (JETBRAINS MONO)</span>
          <span>Odômetros, litragens, coordenadas, placas e moedas</span>
        </div>
        <div class="flex flex-wrap items-baseline gap-4 font-mono sm:gap-6">
          <span class="text-2xl font-extrabold text-white sm:text-3xl">14.280 KM</span>
          <span class="text-2xl font-extrabold text-amber-default sm:text-3xl">2,42 KM/L</span>
          <span class="text-2xl font-extrabold text-expense-blue sm:text-3xl">R$ 28.320,00</span>
          <span class="text-lg text-highway-muted sm:text-xl">NF-e 000.108.921</span>
        </div>
      </div>
    </div>
  </section>
</template>
