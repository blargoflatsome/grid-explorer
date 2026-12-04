/** GET /api/grids/:id — one grid. */
export default defineEventHandler((event) => readGrid(parseGridId(getRouterParam(event, 'id'))))
