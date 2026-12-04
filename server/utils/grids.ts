import { z } from 'zod'
import {
  GRID_FILE_VERSION,
  gridIdSchema,
  gridSchema,
  upgradeGridFile,
  type Grid,
  type NewGrid,
} from '#shared/schemas/grid'

const GRIDS_DIR = 'grids'
const gridPath = (id: string) => `${GRIDS_DIR}/${id}.json`

/** Checks a grid id from a URL before it is used in a file path. */
export function parseGridId(id: string | undefined): string {
  const parsed = gridIdSchema.safeParse(id)
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: 'Not a valid grid id' })
  return parsed.data
}

export function listGridIds(): Promise<string[]> {
  return listJson(GRIDS_DIR)
}

/** Reads and checks one grid file. Throws 404 if missing and 422 if it does not match the format. */
export async function readGrid(id: string): Promise<Grid> {
  const raw = await readJson(gridPath(id))
  if (raw === undefined) {
    throw createError({ statusCode: 404, statusMessage: `No grid called ${id}` })
  }
  const parsed = gridSchema.safeParse(upgradeGridFile(raw))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: `grids/${id}.json does not match the expected format`,
      data: z.treeifyError(parsed.error),
    })
  }
  return parsed.data
}

/** Saves a grid, keeping the last 10 versions as backups. */
export function saveGrid(grid: Grid): Promise<void> {
  return writeJsonWithBackup(gridPath(grid.id), grid)
}

export async function trashGrid(id: string): Promise<boolean> {
  return moveToTrash(gridPath(id))
}

/**
 * A new grid with a free id made from its name. `prep` carries what a copy keeps from the
 * grid it copies; everything else starts from the format's defaults.
 */
export async function createGrid(
  fields: NewGrid,
  prep: Partial<Omit<Grid, keyof NewGrid | 'version' | 'id' | 'createdAt' | 'updatedAt'>> = {},
): Promise<Grid> {
  const id = uniqueSlug(slugify(fields.name), await listGridIds())
  const now = new Date().toISOString()
  const grid = gridSchema.parse({
    ...prep,
    ...fields,
    version: GRID_FILE_VERSION,
    id,
    createdAt: now,
    updatedAt: now,
  })
  await saveGrid(grid)
  return grid
}
