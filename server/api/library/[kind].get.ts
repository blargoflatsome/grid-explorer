/** GET /api/library/:kind — one library file, checked against its schema. */
export default defineEventHandler((event) =>
  readLibrary(parseLibraryKind(getRouterParam(event, 'kind'))),
)
