import { z } from 'zod'
import { isLibraryKind, libraryFileSchemas } from '#shared/schemas/library'

/** GET /api/library/:kind — one library file, checked against its schema. */
export default defineEventHandler(async (event) => {
  const kind = getRouterParam(event, 'kind')
  if (!isLibraryKind(kind)) {
    throw createError({ statusCode: 404, statusMessage: `Unknown library: ${kind}` })
  }

  await ensureLibrary()
  const raw = await readJson(`library/${kind}.json`)
  const schema: z.ZodType = libraryFileSchemas[kind]
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: `library/${kind}.json does not match the expected format`,
      data: z.treeifyError(parsed.error),
    })
  }
  return parsed.data
})
