// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // Fixa workspaceDir na raiz atual para evitar que o Nuxt suba até o repo pai em git worktrees.
  workspaceDir: '.',
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxt/image',
    '@pinia/nuxt',
    '@nuxt/test-utils/module',
    'nuxt-security',
    '@vite-pwa/nuxt',
  ],
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: {
        lang: 'pt-BR',
        class: 'dark',
      },
      title: 'Estrada+ | Telemetria & Controle de Custos',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        {
          name: 'format-detection',
          content: 'telephone=no, date=no, email=no, address=no',
        },
        { name: 'theme-color', content: '#141416' },
      ],
    },
  },
  ui: {
    colorMode: false,
  },
  runtimeConfig: {
    appSecret: process.env.NUXT_APP_SECRET || '',
    databaseUrl: process.env.NUXT_DATABASE_URL || './.data/sqlite/estrada.db',
    smtp: {
      host: process.env.NUXT_SMTP_HOST || '',
      port: Number(process.env.NUXT_SMTP_PORT || 587),
      user: process.env.NUXT_SMTP_USER || '',
      pass: process.env.NUXT_SMTP_PASS || '',
      from: process.env.NUXT_SMTP_FROM || 'Estrada+ Telemetria <no-reply@estradamais.com.br>',
    },
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || '/api',
      appUrl: process.env.NUXT_PUBLIC_APP_URL || 'http://localhost:3000',
    },
  },
  nitro: {
    externals: {
      external: ['better-sqlite3'],
    },
  },
  typescript: {
    strict: true,
    tsConfig: {
      compilerOptions: {
        noUncheckedIndexedAccess: true,
        noImplicitOverride: true,
        exactOptionalPropertyTypes: true,
      },
    },
  },
  icon: {
    serverBundle: {
      collections: ['lucide'],
    },
  },
  fonts: {
    defaults: {
      weights: [400, 500, 600, 700, 800],
    },
    families: [
      { name: 'Oswald', provider: 'google', weights: [500, 600, 700] },
      { name: 'Inter', provider: 'google', weights: [400, 500, 600, 700] },
      { name: 'JetBrains Mono', provider: 'google', weights: [400, 500, 600, 700, 800] },
    ],
  },
  image: {
    quality: 80,
    format: ['webp'],
  },
  pinia: {
    storesDirs: ['./stores/**'],
  },
  compatibilityDate: '2025-07-15',
  $development: {
    devtools: { enabled: true },
  },
  security: {
    headers: {
      contentSecurityPolicy: {
        'worker-src': ["'self'"],
        'manifest-src': ["'self'"],
      },
    },
  },
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'Estrada+ | Telemetria & Custos',
      short_name: 'Estrada+',
      description: 'Telemetria de percurso e controle de custos operacionais para motoristas TAC.',
      theme_color: '#141416',
      background_color: '#141416',
      display: 'standalone',
      lang: 'pt-BR',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    },
    generateSW: {
      globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
      runtimeCaching: [
        {
          urlPattern:
            /^\/(?:login|forgot-password|reset-password|trips|expenses|settings|reports\/print)?$/,
          handler: 'NetworkFirst',
          options: {
            cacheName: 'estrada-pages-cache',
            networkTimeoutSeconds: 3,
          },
        },
        {
          urlPattern: /^\/api\/auth\/.*/,
          handler: 'NetworkOnly',
        },
        {
          urlPattern: /^\/api\/reports\/csv.*/,
          handler: 'NetworkOnly',
        },
      ],
    },
  },
})
