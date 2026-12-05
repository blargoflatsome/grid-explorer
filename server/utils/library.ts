import { z } from 'zod'
import type { Grid } from '#shared/schemas/grid'
import {
  isLibraryKind,
  libraryFileSchemas,
  type LibraryFile,
  type LibraryKind,
  upgradeLibraryFile,
} from '#shared/schemas/library'
import { biomesInUse } from '#shared/utils/library'

const libraryPath = (kind: LibraryKind) => `library/${kind}.json`

/** Checks a library kind from a URL. Throws 404 for an unknown one. */
export function parseLibraryKind(kind: string | undefined): LibraryKind {
  if (!isLibraryKind(kind)) {
    throw createError({ statusCode: 404, statusMessage: `Unknown library: ${kind}` })
  }
  return kind
}

/** Reads and checks one library file, copying the starter set in first if it is missing. */
export async function readLibrary<K extends LibraryKind>(kind: K): Promise<LibraryFile<K>> {
  await ensureLibrary()
  const schema: z.ZodType = libraryFileSchemas[kind]
  const parsed = schema.safeParse(upgradeLibraryFile(await readJson(libraryPath(kind))))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: `library/${kind}.json does not match the expected format`,
      data: z.treeifyError(parsed.error),
    })
  }
  return parsed.data as LibraryFile<K>
}

/** Saves a library file, keeping the last 10 versions as backups. */
export function saveLibrary<K extends LibraryKind>(kind: K, file: LibraryFile<K>): Promise<void> {
  return writeJsonWithBackup(libraryPath(kind), file)
}

/** Every saved grid that can be read. Files that cannot be read are skipped. */
export async function readAllGrids(): Promise<Grid[]> {
  const grids: Grid[] = []
  for (const id of await listGridIds()) {
    try {
      grids.push(await readGrid(parseGridId(id)))
    } catch {
      // The grid list shows files that cannot be read.
    }
  }
  return grids
}

/** The names of the grids that use each biome, by biome id. */
export async function biomeUsage(): Promise<Record<string, string[]>> {
  const usage: Record<string, string[]> = {}
  for (const grid of await readAllGrids()) {
    for (const id of biomesInUse(grid)) (usage[id] ??= []).push(grid.name)
  }
  return usage
}
