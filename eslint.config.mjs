// @ts-check
import prettier from 'eslint-config-prettier'
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  {
    rules: {
      // Components: <template> first, then <script setup lang="ts">.
      'vue/block-order': ['error', { order: ['template', 'script', 'style'] }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  prettier,
)
