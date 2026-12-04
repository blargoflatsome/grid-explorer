import { describe, expect, it } from 'vitest'
import {
  columnLabel,
  MAX_COLUMNS,
  MAX_ROWS,
  neighbourLabel,
  parseSquareLabel,
  squareLabel,
} from '#shared/utils/squares'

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

describe('parseSquareLabel', () => {
  it('reads column and row back from a label', () => {
    expect(parseSquareLabel('A1')).toEqual({ column: 0, row: 0 })
    expect(parseSquareLabel('D12')).toEqual({ column: 3, row: 11 })
  })

  it('refuses anything that is not a square label', () => {
    expect(parseSquareLabel('a1')).toBeUndefined()
    expect(parseSquareLabel('A0')).toBeUndefined()
    expect(parseSquareLabel(`A${MAX_ROWS + 1}`)).toBeUndefined()
  })
})

describe('neighbourLabel', () => {
  it('finds the next square, with north toward row 1', () => {
    expect(neighbourLabel('C3', 'north', 10, 10)).toBe('C2')
    expect(neighbourLabel('C3', 'east', 10, 10)).toBe('D3')
    expect(neighbourLabel('C3', 'south', 10, 10)).toBe('C4')
    expect(neighbourLabel('C3', 'west', 10, 10)).toBe('B3')
  })

  it('gives nothing at the grid edge', () => {
    expect(neighbourLabel('A1', 'north', 10, 10)).toBeUndefined()
    expect(neighbourLabel('A1', 'west', 10, 10)).toBeUndefined()
    expect(neighbourLabel('J10', 'east', 10, 10)).toBeUndefined()
    expect(neighbourLabel('J10', 'south', 10, 10)).toBeUndefined()
  })
})
