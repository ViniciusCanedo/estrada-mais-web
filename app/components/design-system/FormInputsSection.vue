<script setup lang="ts">
import { ref, useId } from 'vue'
import AppResponsiveOverlay from '../layout/AppResponsiveOverlay.vue'
import AppUnitInput from '../ui/AppUnitInput.vue'
import ItemSyncBadge from '../ui/ItemSyncBadge.vue'

const odometerStart = ref('784.320')
const fuelCost = ref('3.465,00')
const odometerError = ref('783.100')
const calculatedAverage = ref('2,41')
const cargoType = ref('Grãos / Granel Sólido (Soja/Milho)')
const operationDate = ref('2026-09-17')
const overlayOpen = ref(false)

const cargoSelectId = useId()
const operationDateId = useId()
</script>

<template>
  <section class="space-y-4">
    <h2 class="flex items-center gap-2 font-display text-xl tracking-wider text-white uppercase">
      <span class="inline-block size-3 bg-amber-default" aria-hidden="true" />
      <span>3. Componentes de Formulário &amp; Estados de Entrada</span>
    </h2>

    <div
      class="grid grid-cols-1 gap-6 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 sm:p-6 md:grid-cols-2"
    >
      <AppUnitInput
        id="ds-odometer-normal"
        v-model="odometerStart"
        label="Odômetro Inicial (Com Unidade)"
        suffix="km"
      >
        <template #hint>Estado Normal / Padrão</template>
      </AppUnitInput>

      <AppUnitInput
        id="ds-fuel-focused"
        v-model="fuelCost"
        label="Custo do Abastecimento (Focado)"
        prefix="R$"
        active
      >
        <template #hint>Estado :focus / Glow de Alta Atenção</template>
      </AppUnitInput>

      <AppUnitInput
        id="ds-odometer-error"
        v-model="odometerError"
        label="KM Final Menor que Inicial (Erro)"
        suffix="km"
        error="Erro: KM final não pode retroceder"
      />

      <label :for="cargoSelectId" class="block space-y-1.5">
        <span class="block font-mono text-xs text-highway-muted">Tipo de Carga (Select)</span>
        <select
          :id="cargoSelectId"
          v-model="cargoType"
          class="w-full rounded-sm border border-asphalt-border bg-asphalt-bg px-3 py-2 text-sm text-white outline-none focus:border-amber-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default"
        >
          <option>Grãos / Granel Sólido (Soja/Milho)</option>
          <option>Carga Frigorificada / Perecível</option>
          <option>Carga Geral / Paletizada</option>
          <option>Contêiner Marítimo</option>
        </select>
      </label>

      <AppUnitInput
        id="ds-average-disabled"
        v-model="calculatedAverage"
        label="Cálculo Automático (Desabilitado)"
        suffix="km/L"
        disabled
      >
        <template #hint>Estado Disabled</template>
      </AppUnitInput>

      <label :for="operationDateId" class="block space-y-1.5">
        <span class="block font-mono text-xs text-highway-muted">Data da Operação (Date)</span>
        <input
          :id="operationDateId"
          v-model="operationDate"
          type="date"
          class="min-h-12 w-full rounded-sm border border-asphalt-border bg-asphalt-bg px-3 py-2 font-mono text-base text-white outline-none focus:border-amber-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-default sm:min-h-10 sm:text-sm"
        />
      </label>

      <div
        class="space-y-3 rounded-md border border-asphalt-border bg-asphalt-bg/60 p-4 md:col-span-2"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-mono text-xs font-semibold text-white">
              Primitivos Offline &amp; Overlay Responsivo
            </p>
            <p class="text-xs text-highway-muted">
              Badges por item e Bottom Sheet automático em mobile.
            </p>
          </div>
          <UButton color="neutral" variant="outline" class="min-h-11" @click="overlayOpen = true">
            Testar Overlay Responsivo
          </UButton>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <ItemSyncBadge status="pendente" />
          <ItemSyncBadge status="sincronizando" />
          <ItemSyncBadge status="conflito" />
          <ItemSyncBadge status="erro" />
        </div>
      </div>
    </div>

    <AppResponsiveOverlay
      v-model:open="overlayOpen"
      title="Exemplo de Overlay Responsivo"
      description="Em mobile exibe Bottom Sheet (UDrawer); em desktop exibe Modal (UModal)."
    >
      <p class="text-sm text-highway-muted">
        Primitivo utilizado nos formulários de viagens, despesas e resolução de conflitos offline.
      </p>
      <template #footer>
        <div class="flex justify-end">
          <UButton color="primary" class="min-h-11" @click="overlayOpen = false">Fechar</UButton>
        </div>
      </template>
    </AppResponsiveOverlay>
  </section>
</template>
