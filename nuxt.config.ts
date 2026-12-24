// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',

  // A local tool: everything renders in the browser, the server only reads and writes files.
  ssr: false,

  modules: ['@nuxt/ui', '@nuxt/eslint', '@pinia/nuxt'],

  css: ['~/assets/css/main.css'],

  devtools: { enabled: true },

  // Listen on this laptop only, never on the network.
  devServer: { host: '127.0.0.1', port: 3210 },

  // Page folders may hold their own components/, composables/ and utils/.
  // Keep Nuxt from turning those files into routes.
  // Claude's worktrees have their own node_modules; watching those can use gigabytes of memory in dev.
  ignore: [
    '.claude',
    '**/pages/**/components/**',
    '**/pages/**/composables/**',
    '**/pages/**/utils/**',
  ],

  typescript: { strict: true },

  // Prettier does the formatting, so ESLint's style rules stay off.
  eslint: { config: { stylistic: false } },
})
