import { describe, expect, it } from 'vitest'
import { GRID_FILE_VERSION, gridSchema, tokenSchema, type Grid } from '#shared/schemas/grid'
import { copiedPrep, resetToStart, resizeStart, saveStart } from '#shared/utils/start'
import { moveToken } from '#shared/utils/tokens'

const now = '2026-12-03T10:00:00.000Z'
const wolf = tokenSchema.parse({
  id: 'wolf-1',
  kind: 'monster',
  typeId: 'wolf',
  number: 1,
  square: 'B2',
  trail: [{ square: 'A1', step: -1 }],
})

const grid = (fields: Partial<Grid> = {}): Grid =>
  gridSchema.parse({
    name: 'Marsh',
    columns: 5,
    rows: 5,
    defaultBiomeId: 'swamp',
    version: GRID_FILE_VERSION,
    id: 'marsh',
    createdAt: now,
    updatedAt: now,
    tokens: [wolf],
    ...fields,
  })

describe('saveStart', () => {
  it('copies the tokens and the clock step', () => {
    const g = grid({ clock: { unit: 'hours', length: 12, current: 2 } })
    const start = saveStart(g, now)
    expect(start).toEqual({ tokens: g.tokens, clockStep: 2, savedAt: now })
    start.tokens[0]!.square = 'E5'
    expect(g.tokens[0]!.square).toBe('B2')
  })
})

describe('resetToStart', () => {
  it('puts tokens, trails and the clock step back, keeping clock settings', () => {
    const g = grid()
    const start = saveStart(g, now)
    const moved = moveToken(g.tokens[0]!, 'C3', 0, true)
    const party = tokenSchema.parse({ id: 'party', kind: 'party', square: 'A1' })
    const state = {
      tokens: [moved, party],
      clock: { unit: 'watches', length: 6, current: 4 },
    }
    expect(resetToStart(state, start)).toEqual({
      tokens: [wolf],
      clock: { unit: 'watches', length: 6, current: 0 },
    })
  })

  it('keeps the clock step within its length', () => {
    const start = { tokens: [], clockStep: 8, savedAt: now }
    expect(
      resetToStart({ tokens: [], clock: { unit: 'hours', length: 5, current: 0 } }, start),
    ).toMatchObject({ clock: { current: 5 } })
  })
})

describe('resizeStart', () => {
  it('moves the starting tokens with the grid', () => {
    const start = saveStart(grid(), now)
    const moved = resizeStart(start, { columns: 5, rows: 5 }, 'left', 1)
    expect(moved?.tokens[0]?.square).toBe('C2')
    expect(moved?.tokens[0]?.trail).toEqual([{ square: 'B1', step: -1 }])
  })

  it('leaves a grid without a start alone', () => {
    expect(resizeStart(undefined, { columns: 5, rows: 5 }, 'top', 1)).toBeUndefined()
  })
})

describe('copiedPrep', () => {
  const roll = { at: now, title: 'Wilderness, d6: 4', result: 'Wolves', step: 1 }

  it('keeps the prep but not the rolls or the log', () => {
    const g = grid({
      squares: { A1: { title: 'Camp' } },
      lines: [
        {
          id: 'l',
          styleId: 'road',
          points: [
            { x: 0, y: 0 },
            { x: 1, y: 1 },
          ],
        },
      ],
      tracking: { dc: 15, nearMissWidth: 3 },
      rolls: [roll],
      log: [{ step: 0, positions: [], rolls: [roll] }],
      clock: { unit: 'days', length: 4, current: 2 },
    })
    const prep = copiedPrep(g)
    expect(prep).toEqual({
      squares: g.squares,
      tokens: g.tokens,
      lines: g.lines,
      clock: g.clock,
      tracking: g.tracking,
      timedEvents: [],
      start: undefined,
    })
    expect(prep).not.toHaveProperty('rolls')
    expect(prep).not.toHaveProperty('log')
    expect(prep.squares).not.toBe(g.squares)
  })

  it('begins at the starting setup when there is one', () => {
    const start = saveStart(grid(), now)
    const g = grid({
      tokens: [moveToken(wolf, 'D4', 3, true)],
      clock: { unit: 'hours', length: 12, current: 3 },
      start,
    })
    const prep = copiedPrep(g)
    expect(prep.tokens).toEqual([wolf])
    expect(prep.clock.current).toBe(0)
    expect(prep.start).toEqual(start)
  })
})
