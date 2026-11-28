<template>
  <div
    data-testid="print-layout"
    class="min-h-dvh bg-white p-4 text-neutral-900 sm:p-6 md:p-10 print:p-0"
  >
    <div class="mx-auto max-w-5xl">
      <slot />
    </div>
  </div>
</template>

<style>
@media print {
  @page {
    size: A4;
    margin: 12mm;
  }

  body {
    background-color: #ffffff;
    color: #111827;
  }
}
</style>
