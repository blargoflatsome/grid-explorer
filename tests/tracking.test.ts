import { describe, expect, it } from 'vitest'
import { tokenSchema, type Token } from '#shared/schemas/grid'
import type { MonsterType } from '#shared/schemas/library'
import {
  fillClue,
  readTracking,
  tierFor,
  tierRanges,
  trackedTypes,
  trackingClues,
} from '#shared/utils/tracking'

const token = (fields: Partial<Token> & Pick<Token, 'id' | 'kind' | 'square'>): Token =>
  tokenSchema.parse(fields)

const wolf = {
  id: 'wolf',
  nearDistance: 1,
  clues: {
    onSquare: { success: '{count} here', nearMiss: 'Something here' },
    onTrail: { success: 'Tracks {age} hours old, heading {direction}', nearMiss: 'Old tracks' },
    nearby: { success: 'A howl from the {direction}', nearMiss: 'Quiet' },
    nowhere: { success: 'Nothing', nearMiss: 'Nothing obvious' },
  },
} satisfies Pick<MonsterType, 'id' | 'nearDistance' | 'clues'>

const w1 = token({
  id: 'w1',
  kind: 'monster',
  typeId: 'wolf',
  number: 1,
  square: 'D4',
  trail: [
    { square: 'B2', step: 1 },
    { square: 'C3', step: 2 },
  ],
})

describe('tierRanges and tierFor', () => {
  const settings = { dc: 13, nearMissWidth: 4 }

  it('splits roll totals around the DC', () => {
    expect(tierRanges(settings)).toEqual({
      success: '13 or higher',
      nearMiss: '9 to 12',
      failure: '8 or lower',
    })
    expect(tierFor(13, settings)).toBe('success')
    expect(tierFor(9, settings)).toBe('nearMiss')
    expect(tierFor(8, settings)).toBe('failure')
  })

  it('handles a near miss of one or none', () => {
    expect(tierRanges({ dc: 10, nearMissWidth: 1 }).nearMiss).toBe('9')
    expect(tierRanges({ dc: 10, nearMissWidth: 0 })).toEqual({
      success: '10 or higher',
      nearMiss: 'none',
      failure: '9 or lower',
    })
  })
})

describe('readTracking', () => {
  it('finds a monster on the square', () => {
    expect(readTracking('D4', [w1], wolf, 3)).toEqual({ situation: 'onSquare', count: 1 })
  })

  it('reads a trail with its age and the way to the next step', () => {
    expect(readTracking('B2', [w1], wolf, 3)).toEqual({
      situation: 'onTrail',
      age: 2,
      direction: 'south-east',
      count: 1,
    })
  })

  it('points the last trail step at the monster', () => {
    expect(readTracking('C3', [w1], wolf, 3)).toMatchObject({ age: 1, direction: 'south-east' })
  })

  it('finds a monster nearby, counting diagonals', () => {
    expect(readTracking('E5', [w1], wolf, 3)).toEqual({
      situation: 'nearby',
      direction: 'north-west',
      count: 1,
    })
  })

  it('reads nowhere when nothing is close', () => {
    expect(readTracking('A5', [w1], wolf, 3)).toEqual({ situation: 'nowhere', count: 0 })
  })

  it('ignores other types', () => {
    const bear = token({ id: 'b1', kind: 'monster', typeId: 'bear', number: 1, square: 'A5' })
    expect(readTracking('A5', [bear], wolf, 0).situation).toBe('nowhere')
  })
})

describe('fillClue', () => {
  it('fills the values and marks missing ones', () => {
    expect(
      fillClue('{age}h {direction} x{count}', {
        situation: 'onTrail',
        age: 2,
        direction: 'east',
        count: 1,
      }),
    ).toBe('2h east x1')
    expect(fillClue('{age} {direction}', { situation: 'nowhere', count: 0 })).toBe(
      'unknown nowhere clear',
    )
  })
})

describe('trackingClues', () => {
  const reading = { situation: 'onTrail' as const, age: 2, direction: 'east', count: 1 }

  it('uses the type’s clue for the situation, with a default failure', () => {
    expect(trackingClues(reading, wolf)).toEqual({
      success: 'Tracks 2 hours old, heading east',
      nearMiss: 'Old tracks',
      failure: 'Nothing readable.',
    })
  })

  it('lets the square replace a tier and adds the biome note to every tier', () => {
    const clues = trackingClues(reading, wolf, { nearMiss: 'A false lead' }, 'Washed away?')
    expect(clues).toEqual({
      success: 'Tracks 2 hours old, heading east\nWashed away?',
      nearMiss: 'A false lead\nWashed away?',
      failure: 'Nothing readable.\nWashed away?',
    })
  })
})

describe('trackedTypes', () => {
  it('keeps the types with a copy on the grid', () => {
    const types = [{ id: 'bear' }, { id: 'wolf' }]
    expect(trackedTypes(types, [w1])).toEqual([{ id: 'wolf' }])
  })
})
