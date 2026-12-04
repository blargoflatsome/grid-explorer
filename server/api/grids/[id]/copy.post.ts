import { copyGridSchema } from '#shared/schemas/grid'

/** POST /api/grids/:id/copy — duplicate a grid under a new name. */
export default defineEventHandler(async (event) => {
  const source = await readGrid(parseGridId(getRouterParam(event, 'id')))
  const { name } = await readValidatedBody(event, copyGridSchema.parse)
  const { label, columns, rows, defaultBiomeId, squares } = source
  return createGrid(
    { name, label, columns, rows, defaultBiomeId },
    { squares: structuredClone(squares) },
  )
})
