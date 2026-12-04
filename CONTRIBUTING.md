# Contributing

Thanks for helping. Grid Explorer is a small tool, so keep changes small and focused.

## Stack

Nuxt 4 (client-only), Vue 3, TypeScript, Nuxt UI 4, Tailwind 4, Pinia, Zod and Vitest, on Node 24 LTS with npm.

## Folder structure

```
app/
  pages/                 one file or folder per page
    grids/[id]/
      index.vue
      components/        used only by this page
      composables/
      utils/
  components/            shared by two or more pages
  composables/           shared
  utils/                 shared helper functions
  stores/                Pinia stores
  assets/css/main.css
  app.config.ts          theme colors
server/
  api/                   reads and writes files only
  utils/storage.ts       the one file-saving module
shared/                  used by both the app and the server
  schemas/               Zod schemas and file upgrades
  utils/                 game rules: dice, squares, clues, trails
starter/library/         generic starter library copied into new data folders
tests/                   Vitest unit tests
```

### Never repeat code

- Before writing a component, composable or helper, look in `app/components`, `app/composables`, `app/utils` and `shared/utils` first.
- Code used by only one page lives in that page's folder (`components/`, `composables/`, `utils/`). As soon as a second page needs it, move it up to the shared folder. Don't copy it.
- Code that both the app and the server use lives in `shared/`.
- Files in page folders aren't auto-imported, so import them by path. `nuxt.config.ts` stops Nuxt from turning them into routes.

## Code standards

- TypeScript in strict mode. No `any`.
- Vue components put `<template>` first, then `<script setup lang="ts">`, then `<style>` if needed. ESLint enforces this order.
- Prettier formats the code (no semicolons, single quotes, 2-space indent, 100-character lines). ESLint checks the code, with its style rules off.
- Use Nuxt UI components and the theme color tokens. Don't add one-off styles.
- File reads and writes go through `server/utils/storage.ts` only.
- Every file format has a Zod schema in `shared/schemas` and a version number. If you change a format, bump the version and add an upgrade step so older data still loads.
- Every function in `shared/utils` has a Vitest test. The UI is checked by hand at 1280 px wide.
- Accessibility: WCAG 2.2 AA. Everything works by keyboard, focus is always visible, contrast is readable in both themes, and color is never the only signal.
- US spelling in code and in the app's text.
- No campaign content in the repo. The starter library stays generic.

## Workflow

1. Make a branch for each change.
2. Before you push, run `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm test`.
3. Open a pull request into `main`. The same checks run on GitHub and must pass before merging.
4. Write commit messages as plain short sentences, such as "Add grid list page".
