import { copyGridSchema } from '#shared/schemas/grid'
import { copiedPrep } from '#shared/utils/start'

/**
 * POST /api/grids/:id/copy — duplicate a grid under a new name. The copy keeps the prep
 * (squares, tokens, lines, clock settings, tracking, timed events and the starting setup),
 * not the roll history or the session log.
 */
export default defineEventHandler(async (event) => {
  const source = await readGrid(parseGridId(getRouterParam(event, 'id')))
  const { name } = await readValidatedBody(event, copyGridSchema.parse)
  const { label, columns, rows, defaultBiomeId } = source
  return createGrid({ name, label, columns, rows, defaultBiomeId }, copiedPrep(source))
})
