# Grid Explorer

The rules for this project live in the AI wiki (`F:\Brain\llm Wiki\Mentok`): read `projects/my-brain.md` and follow its links. This file keeps only what must travel with the code.

## Project rules

- Never commit campaign content (Catacombs of Despair names, NPCs, maps, the Howler grid) or anything from the data folder. The starter library (`starter/library/`) stays generic. The D&D skills are off in this repo; don't read the GM vault from here.
- Wrong folder? Campaign prep belongs in `F:\D&D\oblivion-vault`, the players' site in `F:\websites\COD`, My Brain in `F:\websites\myBrain`. Say so and suggest opening that folder.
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
