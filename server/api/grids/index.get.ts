import type { GridList, GridSummary } from '#shared/schemas/grid'

/** GET /api/grids — every saved grid, newest edited first, plus any files that could not be read. */
export default defineEventHandler(async (): Promise<GridList> => {
  const grids: GridSummary[] = []
  const problems: GridList['problems'] = []

  for (const id of await listGridIds()) {
    try {
      const { name, label, columns, rows, updatedAt } = await readGrid(parseGridId(id))
      grids.push({ id, name, label, columns, rows, updatedAt })
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'statusMessage' in error
          ? String(error.statusMessage)
          : 'The file could not be read'
      problems.push({ file: `grids/${id}.json`, message })
    }
  }

  grids.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return { grids, problems }
})
