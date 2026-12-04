import { z } from 'zod'
import { gridSchema, upgradeGridFile, type Grid } from '#shared/schemas/grid'
import { libraryKinds, type LibraryKind } from '#shared/schemas/library'
import { missingLibraryRefs } from '#shared/utils/exchange'

/**
 * POST /api/grids/import — save an exported grid file as a new grid. Older files are upgraded
 * first. The grid gets a free id made from its name, so it never overwrites one. The answer
 * names any library items the grid points to that this library does not have.
 */
export default defineEventHandler(async (event) => {
  const parsed = gridSchema.safeParse(upgradeGridFile(await readBody(event)))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: 'This is not a Grid Explorer grid file, or it is from a newer version',
      data: z.treeifyError(parsed.error),
    })
  }
  const {
    version: _version,
    id: _id,
    createdAt: _created,
    updatedAt: _updated,
    name,
    label,
    columns,
    rows,
    defaultBiomeId,
    ...prep
  } = parsed.data
  const grid: Grid = await createGrid({ name, label, columns, rows, defaultBiomeId }, prep)

  const library = {} as Record<LibraryKind, { id: string }[]>
  for (const kind of libraryKinds) library[kind] = (await readLibrary(kind)).items
  return { id: grid.id, name: grid.name, missing: missingLibraryRefs(grid, library) }
})
