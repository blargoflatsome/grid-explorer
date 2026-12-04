import { describe, expect, it } from 'vitest'
import { gridSchema, newGridSchema } from '#shared/schemas/grid'
import { MAX_COLUMNS, MAX_ROWS } from '#shared/utils/squares'

const newGrid = { name: 'Marsh', columns: 10, rows: 8, defaultBiomeId: 'swamp' }

describe('new grid', () => {
  it('accepts a normal grid and trims the name', () => {
    const result = newGridSchema.parse({ ...newGrid, name: '  Marsh  ' })
    expect(result.name).toBe('Marsh')
    expect(result.label).toBe('')
  })

  it('refuses sizes outside the limits', () => {
    expect(newGridSchema.safeParse({ ...newGrid, columns: MAX_COLUMNS + 1 }).success).toBe(false)
    expect(newGridSchema.safeParse({ ...newGrid, rows: MAX_ROWS + 1 }).success).toBe(false)
    expect(newGridSchema.safeParse({ ...newGrid, columns: 0 }).success).toBe(false)
  })

  it('needs a name', () => {
    expect(newGridSchema.safeParse({ ...newGrid, name: '   ' }).success).toBe(false)
  })
})

describe('grid file', () => {
  const now = new Date().toISOString()
  const file = { ...newGrid, version: 1, id: 'marsh', createdAt: now, updatedAt: now }

  it('defaults to no square overrides', () => {
    expect(gridSchema.parse(file).squares).toEqual({})
  })

  it('refuses ids that could leave the grids folder', () => {
    expect(gridSchema.safeParse({ ...file, id: '../secrets' }).success).toBe(false)
  })

  it('only accepts chessboard square labels', () => {
    expect(gridSchema.safeParse({ ...file, squares: { B3: { biomeId: 'river' } } }).success).toBe(
      true,
    )
    expect(gridSchema.safeParse({ ...file, squares: { b3: {} } }).success).toBe(false)
  })
})
