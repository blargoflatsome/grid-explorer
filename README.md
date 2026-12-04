# Grid Explorer

A GM tool for building and running travel and hunting maps for tabletop games. It runs on your own laptop and saves everything as JSON files in a folder you choose. There's no account, no hosting and no internet needed.

Grid Explorer was built for the Catacombs of Despair campaign, but it works for any game.

> **Status:** in progress. You can make, copy, rename and delete grids, and edit each square (biome, title, marker, write-up, encounters, exploring directions, notes and links). Select several squares to change them together, or paint biomes across the grid. Add or remove rows and columns at any edge. Edits save automatically, and Undo and Redo (Ctrl+Z, Ctrl+Shift+Z) go back and forward through them. Save a starting setup for tokens, trails and the clock, and reset to it later. The Library screen edits biomes, encounters, encounter tables, monster types and line styles, and a grid can keep encounter tables of its own. Grids and library items import and export as JSON files. The rest is still to come.

## What it does (planned)

- **Grids:** maps made of squares, labelled like a chessboard (A1 top left). You pick the size, up to 26 columns and 40 rows.
- **Squares:** each square has a biome, a title, a write-up, encounters, notes and links. Each one also says what the party learns exploring North, South, East or West, with Success, Near miss and Failure results.
- **Encounters:** events that can happen during play. You can set them on a square as story options or roll them from an encounter table.
- **Tracking:** tracking checks give tiered clues based on where the monsters are right now and the trails they left.
- **Tokens:** the party, monsters and NPCs, with movement history and trails.
- **Drawing:** roads, paths, rivers and trails drawn over the grid.
- **Session clock:** a clock in units you name, with timed events and a session log.
- **Edit mode and Run mode:** prep in Edit mode, then play at the table in Run mode without overwriting your prep.

## Requirements

- [Node.js](https://nodejs.org/) 24 LTS or newer
- A laptop screen 1280 px wide or more. There's no phone or tablet layout.

## Install and run

```sh
git clone https://github.com/blargoflatsome/grid-explorer.git
cd grid-explorer
npm install
npm start
```

`npm start` builds the app, starts it at http://127.0.0.1:3210 and opens your browser. It only listens on your own computer. Press Ctrl+C in the terminal to stop it.

To update, run `git pull`, then `npm install` and `npm start` again.

## Where your data lives

By default, your grids and libraries are saved in `data/` inside the app folder. Git ignores that folder, so `git pull` never touches it.

To keep them somewhere else, such as a backed-up folder or a private git repo, copy `settings.example.json` to `settings.local.json` and set `dataDir`:

```json
{
  "dataDir": "D:/Games/my-campaign/grids"
}
```

On first run, the app copies a small generic starter library into your data folder: biomes, encounters, an encounter table, a sample monster and line styles. You can change it freely, and updates never overwrite it.

```
<data folder>/
  grids/<grid-name>.json
  library/biomes.json
  library/encounters.json
  library/encounter-tables.json
  library/monsters.json
  library/line-styles.json
```

## Development

| Command                | What it does                        |
| ---------------------- | ----------------------------------- |
| `npm run dev`          | Dev server at http://127.0.0.1:3210 |
| `npm run lint`         | ESLint                              |
| `npm run format`       | Prettier, rewrites files            |
| `npm run format:check` | Prettier, check only                |
| `npm run typecheck`    | TypeScript and Vue type check       |
| `npm test`             | Vitest unit tests                   |
| `npm run build`        | Production build                    |

See [CONTRIBUTING.md](CONTRIBUTING.md) for the folder structure and code standards.

## License

[MIT](LICENSE). You can use, change and share Grid Explorer freely, as long as the license notice stays with it.
