/** DELETE /api/grids/:id — move the grid file to trash/ in the data folder. */
export default defineEventHandler(async (event) => {
  const id = parseGridId(getRouterParam(event, 'id'))
  if (!(await trashGrid(id))) {
    throw createError({ statusCode: 404, statusMessage: `No grid called ${id}` })
  }
  return { deleted: id }
})
