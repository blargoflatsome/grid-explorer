import { z } from 'zod'
import type { Grid } from '../schemas/grid'
import {
  LIBRARY_FILE_VERSION,
  libraryExportSchema,
  upgradeLibraryFile,
  type LibraryExport,
  type LibraryFile,
  type LibraryKind,
} from '../schemas/library'
import { biomesInUse, newItemId } from './library'
import { slugify } from './slug'

/** A file name for an export, such as "dark-forest.json". */
export function exportFileName(name: string): string {
  return `${slugify(name, 'export')}.json`
}

/** An export file for library items of one kind. */
export function libraryExport<K extends LibraryKind>(
  kind: K,
  items: LibraryFile<K>['items'],
): LibraryExport {
  return { kind, version: LIBRARY_FILE_VERSION, items } as LibraryExport
}

/** Reads an imported library file, or says in words why it can't be used. */
export function parseLibraryExport(
  raw: unknown,
): { ok: true; file: LibraryExport } | { ok: false; error: string } {
  const parsed = libraryExportSchema.safeParse(upgradeLibraryFile(raw))
  if (parsed.success) return { ok: true, file: parsed.data }
  const kind =
    raw && typeof raw === 'object' && 'kind' in raw ? String((raw as { kind: unknown }).kind) : ''
  return {
    ok: false,
    error: kind
      ? `This ${kind} file does not match the expected format: ${z.prettifyError(parsed.error)}`
      : 'This is not a Grid Explorer library file.',
  }
}

/** Ids of imported items that are already in the list. */
export function clashingIds(
  existing: readonly { id: string }[],
  imported: readonly { id: string }[],
): string[] {
  const have = new Set(existing.map((i) => i.id))
  return imported.filter((i) => have.has(i.id)).map((i) => i.id)
}

/**
 * Adds imported items to a list. An item whose id is already there replaces it, or, with
 * "keepBoth", is added under a new id made from its name.
 */
export function mergeImported<T extends { id: string }>(
  existing: readonly T[],
  imported: readonly T[],
  mode: 'replace' | 'keepBoth',
  nameOf: (item: T) => string,
): T[] {
  const items = [...existing]
  for (const item of imported) {
    const at = items.findIndex((i) => i.id === item.id)
    if (at === -1) items.push(item)
    else if (mode === 'replace') items[at] = item
    else
      items.push({
        ...item,
        id: newItemId(
          nameOf(item),
          items.map((i) => i.id),
        ),
      })
  }
  return items
}

/** The library ids a grid points to, by kind. Its own encounter tables are left out. */
export function libraryRefs(grid: Grid): Record<LibraryKind, Set<string>> {
  const refs: Record<LibraryKind, Set<string>> = {
    biomes: biomesInUse(grid),
    encounters: new Set(),
    'encounter-tables': new Set(),
    monsters: new Set(),
    'line-styles': new Set(grid.lines.map((l) => l.styleId)),
  }
  for (const square of Object.values(grid.squares)) {
    for (const e of square.encounters ?? []) refs.encounters.add(e.encounterId)
    if (square.encounterTable) refs['encounter-tables'].add(square.encounterTable.tableId)
  }
  for (const table of grid.encounterTables) {
    for (const entry of table.entries) {
      if (entry.encounterId) refs.encounters.add(entry.encounterId)
      if (entry.tableId) refs['encounter-tables'].add(entry.tableId)
    }
  }
  for (const table of grid.encounterTables) refs['encounter-tables'].delete(table.id)
  for (const token of grid.tokens) if (token.typeId) refs.monsters.add(token.typeId)
  return refs
}

/** The library ids a grid points to that the library does not have, by kind. */
export function missingLibraryRefs(
  grid: Grid,
  library: Record<LibraryKind, readonly { id: string }[]>,
): Partial<Record<LibraryKind, string[]>> {
  const missing: Partial<Record<LibraryKind, string[]>> = {}
  for (const [kind, ids] of Object.entries(libraryRefs(grid)) as [LibraryKind, Set<string>][]) {
    const have = new Set(library[kind].map((i) => i.id))
    const gone = [...ids].filter((id) => !have.has(id)).sort()
    if (gone.length) missing[kind] = gone
  }
  return missing
}
