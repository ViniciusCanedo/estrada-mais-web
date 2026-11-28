<template>
  <UApp :toaster="{ ui: { viewport: 'bottom-20 lg:bottom-4' } }">
    <NuxtRouteAnnouncer />
    <div
      class="min-h-dvh bg-asphalt-bg text-highway-fg selection:bg-amber-default selection:text-asphalt-bg"
    >
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </div>
  </UApp>
</template>
