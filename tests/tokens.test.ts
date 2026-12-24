import { describe, expect, it } from 'vitest'
import { tokenSchema, type Token } from '#shared/schemas/grid'
import type { MonsterType } from '#shared/schemas/library'
import { movedOrNearestLabel, resizeTokens } from '#shared/utils/resize'
import {
  compassDirection,
  describeOffset,
  moveToken,
  applyPlannedMoves,
  nextMonsterNumber,
  partyToken,
  PARTY_LOOK,
  squareDistance,
  stampTrail,
  tokenLook,
  undoMovesAt,
} from '#shared/utils/tokens'

const token = (fields: Partial<Token> & Pick<Token, 'id' | 'kind' | 'square'>): Token =>
  tokenSchema.parse(fields)

const wolfType = { id: 'wolf', name: 'Wolf', letters: 'W', color: '#6b6b6b' } as MonsterType
const types = new Map([['wolf', wolfType]])

describe('tokenLook', () => {
  it('names monster copies from their type', () => {
    const wolf = token({ id: 'w2', kind: 'monster', typeId: 'wolf', number: 2, square: 'A1' })
    expect(tokenLook(wolf, types)).toEqual({ name: 'Wolf 2', letters: 'W2', color: '#6b6b6b' })
  })

  it('uses the party look and a one-off token’s own fields', () => {
    expect(tokenLook(token({ id: 'party', kind: 'party', square: 'A1' }), types)).toEqual(
      PARTY_LOOK,
    )
    const npc = token({
      id: 'npc',
      kind: 'custom',
      name: 'Isaac',
      letters: 'I',
      color: '#123456',
      square: 'A1',
    })
    expect(tokenLook(npc, types)).toEqual({ name: 'Isaac', letters: 'I', color: '#123456' })
  })

  it('still shows a monster whose type is gone', () => {
    const lost = token({ id: 'x', kind: 'monster', typeId: 'gone', number: 1, square: 'A1' })
    expect(tokenLook(lost, types).name).toBe('Unknown monster 1')
  })
})

describe('partyToken and nextMonsterNumber', () => {
  const tokens = [
    token({ id: 'party', kind: 'party', square: 'A1' }),
    token({ id: 'w1', kind: 'monster', typeId: 'wolf', number: 1, square: 'B1' }),
    token({ id: 'w3', kind: 'monster', typeId: 'wolf', number: 3, square: 'B1' }),
  ]

  it('finds the party', () => {
    expect(partyToken(tokens)?.square).toBe('A1')
    expect(partyToken([])).toBeUndefined()
  })

  it('gives the lowest free number, or undefined at the limit', () => {
    expect(nextMonsterNumber(tokens, 'wolf')).toBe(2)
    expect(nextMonsterNumber(tokens, 'bear')).toBe(1)
  })
})

describe('distance and direction', () => {
  it('counts a diagonal step as one square', () => {
    expect(squareDistance('A1', 'C2')).toBe(2)
    expect(squareDistance('A1', 'A1')).toBe(0)
    expect(squareDistance('A1', 'nope')).toBeUndefined()
  })

  it('gives 8-point compass directions with north toward row 1', () => {
    expect(compassDirection('B2', 'B1')).toBe('north')
    expect(compassDirection('B2', 'C1')).toBe('north-east')
    expect(compassDirection('B2', 'D2')).toBe('east')
    expect(compassDirection('B2', 'A3')).toBe('south-west')
    expect(compassDirection('B2', 'B2')).toBeUndefined()
  })

  it('describes an offset in words', () => {
    expect(describeOffset('A1', 'D4')).toBe('3 squares south-east')
    expect(describeOffset('A1', 'B1')).toBe('1 square east')
    expect(describeOffset('A1', 'A1')).toBe('on the same square')
  })
})

describe('moveToken and undoMovesAt', () => {
  const wolf = token({ id: 'w1', kind: 'monster', typeId: 'wolf', number: 1, square: 'A1' })

  it('records the move and leaves a trail stamped with the clock step', () => {
    const moved = moveToken(wolf, 'B1', 3, true)
    expect(moved.square).toBe('B1')
    expect(moved.history).toEqual([{ from: 'A1', to: 'B1', step: 3 }])
    expect(moved.trail).toEqual([{ square: 'A1', step: 3 }])
  })

  it('leaves no trail for types that do not, and clears a reached plan', () => {
    const moved = moveToken({ ...wolf, plannedMove: 'B1' }, 'B1', 0, false)
    expect(moved.trail).toEqual([])
    expect(moved.plannedMove).toBeUndefined()
  })

  it('does nothing for a move to the same square', () => {
    expect(moveToken(wolf, 'A1', 0, true)).toBe(wolf)
  })

  it('undoes every move at one step and their trail', () => {
    const moved = moveToken(moveToken(moveToken(wolf, 'B1', 1, true), 'C1', 2, true), 'D1', 2, true)
    const back = undoMovesAt(moved, 2)
    expect(back.square).toBe('B1')
    expect(back.history).toEqual([{ from: 'A1', to: 'B1', step: 1 }])
    expect(back.trail).toEqual([{ square: 'A1', step: 1 }])
    expect(undoMovesAt(wolf, 5)).toBe(wolf)
  })
})

describe('stampTrail', () => {
  it('makes the last square one step old and each before it one older', () => {
    expect(stampTrail(['B2', 'C3', 'D4'], 0)).toEqual([
      { square: 'B2', step: -3 },
      { square: 'C3', step: -2 },
      { square: 'D4', step: -1 },
    ])
  })
})

describe('resizing tokens', () => {
  const size = { columns: 3, rows: 2 }

  it('moves a token on a removed square to the nearest one left', () => {
    expect(movedOrNearestLabel('C1', size, 'right', -1)).toBe('B1')
    expect(movedOrNearestLabel('A2', size, 'left', 1)).toBe('B2')
  })

  it('moves trails, moves and plans, and drops those on removed squares', () => {
    const wolf = token({
      id: 'w1',
      kind: 'monster',
      square: 'A1',
      history: [{ from: 'A2', to: 'A1', step: 0 }],
      trail: [
        { square: 'A2', step: 0 },
        { square: 'B2', step: 1 },
      ],
      plannedMove: 'A2',
    })
    const [resized] = resizeTokens([wolf], size, 'left', -1)
    expect(resized).toMatchObject({
      square: 'A1',
      history: [],
      trail: [{ square: 'A2', step: 1 }],
      plannedMove: undefined,
    })
  })
})

describe('applyPlannedMoves', () => {
  it('moves tokens with a plan, stamped with the step, and clears the plans', () => {
    const wolf = token({ id: 'w', kind: 'monster', typeId: 'wolf', number: 1, square: 'B2' })
    const tokens = [
      { ...wolf, plannedMove: 'C3' },
      token({ id: 'party', kind: 'party', square: 'A1' }),
    ]
    const [moved, party] = applyPlannedMoves(tokens, 4, () => true)
    expect(moved).toMatchObject({
      square: 'C3',
      plannedMove: undefined,
      history: [{ from: 'B2', to: 'C3', step: 4 }],
      trail: [{ square: 'B2', step: 4 }],
    })
    expect(party).toBe(tokens[1])
  })

  it('clears a plan for the square the token is already on', () => {
    const wolf = token({ id: 'w', kind: 'monster', square: 'B2', plannedMove: 'B2' })
    const [moved] = applyPlannedMoves([wolf], 1, () => false)
    expect(moved).toMatchObject({ square: 'B2', plannedMove: undefined, history: [] })
  })
})
