/** GET /api/library/usage — the names of the grids that use each biome, by biome id. */
export default defineEventHandler(async () => ({ biomes: await biomeUsage() }))
