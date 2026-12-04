import { newGridSchema } from '#shared/schemas/grid'

/** POST /api/grids — make a new, blank grid. */
export default defineEventHandler(async (event) => {
  const fields = await readValidatedBody(event, newGridSchema.parse)
  return createGrid(fields)
})
