# Grid Explorer — Claude Code rules

A local GM tool for building and running travel and hunting grids for tabletop games. It's public on GitHub so anyone can clone and run it. Nuxt 4 (client-only) + Nuxt UI 4 + Tailwind 4 + Pinia + Zod, on Node 24.

**Start every session by reading this file, [README.md](README.md) and [CONTRIBUTING.md](CONTRIBUTING.md) (folder structure and code standards). Then read only the files the task touches.**

The full feature spec is the "Spec: Grid Explorer" doc: https://claude.ai/artifact/GT4Z1CSGiVTpxEhdfV1C8b

## Key rules

- **Don't guess.** If a feature, rule or behavior isn't clear from the spec, ask.
- **The repo is public.** Never commit campaign content (Catacombs of Despair names, NPCs, maps, the Howler grid) or anything from the user's data folder. The starter library stays generic. The D&D skills are off in this repo; don't read the GM vault from here.
- **Wrong folder?** Campaign prep belongs in `F:\D&D\oblivion-vault`, the players' site in `F:\websites\COD`, My Brain in `F:\websites\myBrain`. Say so and suggest opening that folder.
- **Never repeat code.** Look in the shared folders first. Page-only code goes in the page's folder and moves up to `app/components`, `app/composables`, `app/utils` or `shared/` once a second page needs it.
- **Components:** `<template>` first, then `<script setup lang="ts">`. Use Nuxt UI components and the theme tokens in `app/app.config.ts` and `app/assets/css/main.css`, not one-off styles.
- **Files:** every read and write goes through `server/utils/storage.ts`. Every file format has a Zod schema and a version number in `shared/schemas`. If you change a format, bump the version and add an upgrade step.
- **Accessibility:** WCAG 2.2 AA. Use real headings in order, full keyboard use (arrow keys around the grid), visible focus and readable contrast in light and dark. Color is never the only signal. Layout is for laptops at 1280 px wide and up.
- **Modern web:** for HTML, CSS and browser JS, use the `modern-web-guidance` skill before writing ad-hoc solutions (Baseline Widely available; newer features only with a fallback).
- US spelling in code and app text. Prettier formats the code; don't hand-format.

## Checking work

After a change, run `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm test`, then look at the changed screens in the dev server at 1280 px. No screenshots unless the user asks.

## Git

- Default branch: `main`. One branch per change, then a pull request into `main`. CI must pass.
- Commit messages are plain short sentences.
- Ask before pushing, opening pull requests or merging.

## Commands

- `npm run dev`: dev server on http://127.0.0.1:3210
- `npm start`: build, then run and open the browser
- `npm run lint` / `npm run format` / `npm run typecheck` / `npm test` / `npm run build`
