import type { z } from 'zod'
import { libraryFileSchemas, type LibraryFile, type LibraryKind } from '#shared/schemas/library'
import { duplicateIds } from '#shared/utils/library'

/**
 * PUT /api/library/:kind — save a whole library file. Ids must be unique, and a biome that a
 * grid still uses cannot be removed.
 */
export default defineEventHandler(async (event) => {
  const kind = parseLibraryKind(getRouterParam(event, 'kind'))
  const schema: z.ZodType = libraryFileSchemas[kind]
  const file = (await readValidatedBody(event, schema.parse)) as LibraryFile<LibraryKind>

  const repeated = duplicateIds(file.items)
  if (repeated.length) {
    throw createError({
      statusCode: 400,
      statusMessage: `More than one item has the id ${repeated.join(', ')}`,
    })
  }

  if (kind === 'biomes') {
    const kept = new Set(file.items.map((b) => b.id))
    const usage = await biomeUsage()
    const removedInUse = (await readLibrary('biomes')).items.filter(
      (b) => !kept.has(b.id) && usage[b.id]?.length,
    )
    if (removedInUse.length) {
      const names = removedInUse.map((b) => `${b.name} (${usage[b.id]!.join(', ')})`)
      throw createError({
        statusCode: 409,
        statusMessage: `Biomes in use can't be deleted: ${names.join('; ')}. Change those squares first.`,
      })
    }
  }

  await saveLibrary(kind, file)
  return file
})
