import { describe, expect, it } from 'vitest'
import {
  labelsAtEdge,
  movedLabel,
  resizedSize,
  resizeLog,
  resizeSquares,
  resizeTimedEvents,
} from '#shared/utils/resize'
import { MAX_COLUMNS, MAX_ROWS } from '#shared/utils/squares'

const size = { columns: 3, rows: 2 }

describe('resizedSize', () => {
  it('adds and removes columns at the sides and rows at the top and bottom', () => {
    expect(resizedSize(size, 'left', 1)).toEqual({ columns: 4, rows: 2 })
    expect(resizedSize(size, 'right', -1)).toEqual({ columns: 2, rows: 2 })
    expect(resizedSize(size, 'top', 2)).toEqual({ columns: 3, rows: 4 })
    expect(resizedSize(size, 'bottom', -1)).toEqual({ columns: 3, rows: 1 })
  })

  it('refuses sizes below 1 or above the limits', () => {
    expect(resizedSize({ columns: 1, rows: 1 }, 'left', -1)).toBeUndefined()
    expect(resizedSize({ columns: MAX_COLUMNS, rows: 1 }, 'right', 1)).toBeUndefined()
    expect(resizedSize({ columns: 1, rows: MAX_ROWS }, 'bottom', 1)).toBeUndefined()
  })
})

describe('movedLabel', () => {
  it('moves squares right or down when adding at the left or top', () => {
    expect(movedLabel('A1', size, 'left', 1)).toBe('B1')
    expect(movedLabel('C2', size, 'top', 1)).toBe('C3')
  })

  it('keeps labels when adding or removing at the right or bottom', () => {
    expect(movedLabel('B2', size, 'right', 1)).toBe('B2')
    expect(movedLabel('B1', size, 'bottom', -1)).toBe('B1')
  })

  it('drops squares in a removed row or column', () => {
    expect(movedLabel('A2', size, 'left', -1)).toBeUndefined()
    expect(movedLabel('B2', size, 'left', -1)).toBe('A2')
    expect(movedLabel('C1', size, 'right', -1)).toBeUndefined()
    expect(movedLabel('A2', size, 'bottom', -1)).toBeUndefined()
  })

  it('returns undefined for a bad label or a resize out of limits', () => {
    expect(movedLabel('a1', size, 'left', 1)).toBeUndefined()
    expect(movedLabel('A1', { columns: 1, rows: 1 }, 'top', -1)).toBeUndefined()
  })
})

describe('labelsAtEdge', () => {
  it('lists the squares in the outer rows or columns', () => {
    expect(labelsAtEdge(size, 'left')).toEqual(['A1', 'A2'])
    expect(labelsAtEdge(size, 'right')).toEqual(['C1', 'C2'])
    expect(labelsAtEdge(size, 'top')).toEqual(['A1', 'B1', 'C1'])
    expect(labelsAtEdge(size, 'bottom', 2)).toEqual(['A2', 'B2', 'C2', 'A1', 'B1', 'C1'])
  })
})

describe('resizeSquares', () => {
  const squares = { A1: 'camp', B2: 'lake', C1: 'cave' }

  it('moves content with its square', () => {
    expect(resizeSquares(squares, size, 'left', 1)).toEqual({
      size: { columns: 4, rows: 2 },
      squares: { B1: 'camp', C2: 'lake', D1: 'cave' },
    })
  })

  it('drops content in removed rows or columns', () => {
    expect(resizeSquares(squares, size, 'top', -1)).toEqual({
      size: { columns: 3, rows: 1 },
      squares: { B1: 'lake' },
    })
  })

  it('returns undefined when the size is out of limits', () => {
    expect(resizeSquares(squares, { columns: 1, rows: 1 }, 'right', -1)).toBeUndefined()
  })
})

describe('resizeTimedEvents', () => {
  it('moves square events and drops those on removed squares', () => {
    const events = [
      { id: '1', step: 1, note: 'a', target: { kind: 'square' as const, square: 'A1' } },
      { id: '2', step: 1, note: 'b', target: { kind: 'square' as const, square: 'B1' } },
      { id: '3', step: 1, note: 'c', target: { kind: 'biome' as const, biomeId: 'river' } },
    ]
    const moved = resizeTimedEvents(events, { columns: 3, rows: 3 }, 'left', -1)
    expect(moved.map((e) => e.target)).toEqual([
      { kind: 'square', square: 'A1' },
      { kind: 'biome', biomeId: 'river' },
    ])
  })
})

describe('resizeLog', () => {
  it('moves logged positions with their squares', () => {
    const log = [
      { step: 0, rolls: [], positions: [{ tokenId: 'p', name: 'P', square: 'A1', hidden: false }] },
    ]
    expect(resizeLog(log, { columns: 3, rows: 3 }, 'top', 1)[0]?.positions[0]?.square).toBe('A2')
    expect(resizeLog(log, { columns: 3, rows: 3 }, 'left', -1)[0]?.positions).toEqual([])
  })
})
