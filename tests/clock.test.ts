import { describe, expect, it } from 'vitest'
import { clockSchema, tokenSchema, type TimedEvent, type Token } from '#shared/schemas/grid'
import {
  advanceClock,
  boxName,
  countUnits,
  deadlineReached,
  logStep,
  rewindClock,
  singularUnit,
  stepName,
  timedEventIsFor,
  timedEventsAt,
  withClockSettings,
} from '#shared/utils/clock'
import { moveToken } from '#shared/utils/tokens'

describe('singularUnit', () => {
  it('drops a plural ending', () => {
    expect(singularUnit('hours')).toBe('hour')
    expect(singularUnit('watches')).toBe('watch')
    expect(singularUnit('days')).toBe('day')
  })

  it('leaves words that are not plural', () => {
    expect(singularUnit('glass')).toBe('glass')
    expect(singularUnit('turn')).toBe('turn')
  })
})

describe('countUnits', () => {
  it('uses the singular for one', () => {
    expect(countUnits(1, 'hours')).toBe('1 hour')
    expect(countUnits(3, 'hours')).toBe('3 hours')
    expect(countUnits(0, 'rounds')).toBe('0 rounds')
  })
})

describe('stepName', () => {
  it('names steps by the unit, with Start for 0', () => {
    expect(stepName(3, 'hours')).toBe('Hour 3')
    expect(stepName(0, 'hours')).toBe('Start')
    expect(stepName(-2, 'hours')).toBe('2 hours before the start')
  })
})

const clock = (fields: object = {}) => clockSchema.parse(fields)
const dusk = { label: 'Dusk', note: 'The wolves hunt.' }

describe('deadlineReached and boxName', () => {
  it('reaches the deadline only on the final box', () => {
    expect(deadlineReached(clock({ length: 3, current: 3, deadline: dusk }))).toBe(true)
    expect(deadlineReached(clock({ length: 3, current: 2, deadline: dusk }))).toBe(false)
    expect(deadlineReached(clock({ length: 3, current: 3 }))).toBe(false)
  })

  it('names the final box after the deadline', () => {
    const c = clock({ length: 3, deadline: dusk })
    expect(boxName(3, c)).toBe('Dusk')
    expect(boxName(2, c)).toBe('Hour 2')
  })
})

const token = (fields: Partial<Token> & Pick<Token, 'id' | 'kind' | 'square'>): Token =>
  tokenSchema.parse(fields)
const nameOf = (t: Token) => t.id

describe('logStep', () => {
  it('records every token and the rolls made at that step', () => {
    const rolls = [
      { at: '2026-12-03T10:00:00.000Z', title: 'A', result: 'x', step: 1 },
      { at: '2026-12-03T10:01:00.000Z', title: 'B', result: 'y', step: 2 },
    ]
    const entry = logStep(1, [token({ id: 'party', kind: 'party', square: 'B2' })], rolls, nameOf)
    expect(entry).toEqual({
      step: 1,
      positions: [{ tokenId: 'party', name: 'party', square: 'B2', hidden: false }],
      rolls: [rolls[0]],
    })
  })
})

describe('advanceClock and rewindClock', () => {
  const party = token({ id: 'party', kind: 'party', square: 'A1' })

  it('steps on and logs the step it leaves', () => {
    const next = advanceClock({ clock: clock(), tokens: [party], rolls: [], log: [] }, nameOf)
    expect(next?.clock.current).toBe(1)
    expect(next?.log.map((e) => e.step)).toEqual([0])
  })

  it('stops at the end of the clock', () => {
    const state = { clock: clock({ length: 2, current: 2 }), tokens: [], rolls: [], log: [] }
    expect(advanceClock(state, nameOf)).toBeUndefined()
  })

  it('steps back, undoing moves made at the step it leaves and reopening the step before', () => {
    const moved = moveToken(party, 'B1', 2, false)
    const state = {
      clock: clock({ current: 2 }),
      tokens: [moved],
      rolls: [],
      log: [logStep(0, [party], [], nameOf), logStep(1, [party], [], nameOf)],
    }
    const back = rewindClock(state)
    expect(back?.clock.current).toBe(1)
    expect(back?.tokens[0]?.square).toBe('A1')
    expect(back?.log.map((e) => e.step)).toEqual([0])
  })

  it('does not step back past the start', () => {
    expect(rewindClock({ clock: clock(), tokens: [], rolls: [], log: [] })).toBeUndefined()
  })
})

describe('withClockSettings', () => {
  it('keeps the current step within the new length', () => {
    const c = withClockSettings(clock({ current: 8 }), { unit: 'watches', length: 4 })
    expect(c).toEqual({ unit: 'watches', length: 4, current: 4, deadline: undefined })
  })
})

describe('timed events', () => {
  const events: TimedEvent[] = [
    { id: '1', step: 2, note: 'Square', target: { kind: 'square', square: 'B2' } },
    { id: '2', step: 2, note: 'Biome', target: { kind: 'biome', biomeId: 'river' } },
    { id: '3', step: 3, note: 'Token', target: { kind: 'token', tokenId: 'wolf-1' } },
  ]

  it('picks the events of one step', () => {
    expect(timedEventsAt(events, 2).map((e) => e.id)).toEqual(['1', '2'])
  })

  it('matches a square directly or by biome, and a token', () => {
    const onB2 = { square: 'B2', biomeId: 'forest' }
    expect(events.filter((e) => timedEventIsFor(e, onB2)).map((e) => e.id)).toEqual(['1'])
    const onRiver = { square: 'C3', biomeId: 'river' }
    expect(events.filter((e) => timedEventIsFor(e, onRiver)).map((e) => e.id)).toEqual(['2'])
    expect(timedEventIsFor(events[2]!, { tokenId: 'wolf-1' })).toBe(true)
  })
})
