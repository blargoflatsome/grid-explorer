import { describe, expect, it } from 'vitest'
import { columnLabel, MAX_COLUMNS, MAX_ROWS, squareLabel } from '#shared/utils/squares'

describe('square labels', () => {
  it('labels like a chessboard, A1 top left', () => {
    expect(squareLabel(0, 0)).toBe('A1')
    expect(squareLabel(3, 3)).toBe('D4')
    expect(squareLabel(MAX_COLUMNS - 1, MAX_ROWS - 1)).toBe(`Z${MAX_ROWS}`)
  })

  it('refuses columns and rows outside the grid limits', () => {
    expect(() => columnLabel(MAX_COLUMNS)).toThrow(RangeError)
    expect(() => squareLabel(0, MAX_ROWS)).toThrow(RangeError)
    expect(() => squareLabel(-1, 0)).toThrow(RangeError)
  })
})
