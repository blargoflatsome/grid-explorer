# Grid Explorer

Local GM tool for tabletop travel and hunting grids. Public repo.

Read README.md first.

## Stack

Nuxt 4 (client-only), Nuxt UI 4, Tailwind 4, Pinia, Zod, Vitest. Node 24, npm.

## Project rules (override or add to the shared ones)

- Never commit campaign content (Catacombs of Despair names, NPCs, maps, the Howler grid) or anything from the data folder. The starter library (`starter/library/`) stays generic.
- Page-only code lives in its page folder (`app/pages/<page>/components|composables|utils`, imported by path). Move it to `app/components|composables|utils` when a second page needs it. Code shared by app and server goes in `shared/`; game rules in `shared/utils`.
- Use Nuxt UI components and the theme tokens in `app/app.config.ts` and `app/assets/css/main.css`.
- All file reads and writes go through `server/utils/storage.ts`; `server/api` only reads and writes files.
- Every file format has a Zod schema and version in `shared/schemas`. Changing a format: bump the version and add an upgrade step.
- Every `shared/utils` function has a Vitest test.
- Laptop layout, 1280 px and up (not mobile first).
- Arrow keys move around the grid.
- US spelling in code and app text.
- Use the `modern-web-guidance` skill before ad-hoc HTML, CSS or browser JS.
- After a change run `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm test`, then check changed screens in the dev server at 1280 px. No screenshots unless asked. CI runs the same checks.
- Commits: plain short sentences. Ask before pushing or opening pull requests.
