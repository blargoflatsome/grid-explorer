import { gridSchema } from '#shared/schemas/grid'

/** PUT /api/grids/:id — save a whole grid. The id and created date cannot change. */
export default defineEventHandler(async (event) => {
  const id = parseGridId(getRouterParam(event, 'id'))
  const body = await readValidatedBody(event, gridSchema.parse)
  if (body.id !== id) {
    throw createError({ statusCode: 400, statusMessage: 'The grid id does not match the address' })
  }
  const existing = await readGrid(id)
  const grid = { ...body, createdAt: existing.createdAt, updatedAt: new Date().toISOString() }
  await saveGrid(grid)
  return grid
})
