import { describe, expect, it } from 'vitest'
import type { EncounterTable } from '#shared/schemas/library'
import { describeRoll, MAX_TABLE_DEPTH, rollRule, rollTable } from '#shared/utils/rolls'

/** A random source that gives each value in turn. */
const fixed =
  (...values: number[]) =>
  () =>
    values.shift() ?? 0

const range = (min: number, max = min) => ({ min, max })

const tables = new Map<string, EncounterTable>([
  [
    'road',
    {
      id: 'road',
      name: 'Road',
      die: 'd6',
      entries: [
        { range: range(1, 3), encounterId: 'merchant' },
        { range: range(4, 6), tableId: 'plague' },
      ],
      links: [],
    },
  ],
  [
    'plague',
    {
      id: 'plague',
      name: 'Plague Victims',
      die: 'pick',
      entries: [
        { range: range(1), encounterId: 'beggar' },
        { range: range(1), encounterId: 'cart' },
      ],
      links: [],
    },
  ],
  [
    'gap',
    {
      id: 'gap',
      name: 'Gap',
      die: 'd4',
      entries: [{ range: range(1), encounterId: 'x' }],
      links: [],
    },
  ],
  [
    'loop',
    {
      id: 'loop',
      name: 'Loop',
      die: 'd4',
      entries: [{ range: range(1, 4), tableId: 'loop' }],
      links: [],
    },
  ],
])

describe('rollTable', () => {
  it('finds the entry whose range covers the roll', () => {
    expect(rollTable('road', tables, fixed(0))).toEqual({
      steps: [{ tableId: 'road', tableName: 'Road', die: 'd6', roll: 1, range: '1-3' }],
      encounterId: 'merchant',
    })
  })

  it('follows an entry into another table, and "pick" picks an entry', () => {
    const result = rollTable('road', tables, fixed(0.9, 0.6))
    expect(result.encounterId).toBe('cart')
    expect(result.steps.map((s) => [s.tableName, s.roll, s.range])).toEqual([
      ['Road', 6, '4-6'],
      ['Plague Victims', 2, undefined],
    ])
  })

  it('says when no entry covers the roll', () => {
    const result = rollTable('gap', tables, fixed(0.9))
    expect(result.encounterId).toBeUndefined()
    expect(result.problem).toBe('No entry in Gap covers a roll of 4.')
  })

  it('says when the table is missing', () => {
    expect(rollTable('nope', tables).problem).toBe('There is no table with the id "nope".')
  })

  it('stops a table that points back to itself', () => {
    const result = rollTable('loop', tables, fixed())
    expect(result.steps).toHaveLength(MAX_TABLE_DEPTH)
    expect(result.problem).toMatch(/point back to itself/)
  })
})

describe('rollRule', () => {
  const rule = {
    reminder: 'If the party ends an hour here, roll d6.',
    die: 'd6' as const,
    outcomes: [{ range: range(5, 6), text: 'Something arrives.' }],
  }

  it('gives the outcome for the roll', () => {
    expect(rollRule(rule, fixed(0.9))).toEqual({
      die: 'd6',
      roll: 6,
      outcome: 'Something arrives.',
    })
  })

  it('gives no outcome when none covers the roll', () => {
    expect(rollRule(rule, fixed(0))).toEqual({ die: 'd6', roll: 1, outcome: undefined })
  })

  it('returns undefined for a rule with no die', () => {
    expect(rollRule({ reminder: 'Careful.', outcomes: [] })).toBeUndefined()
  })
})

describe('describeRoll', () => {
  it('shows the die and number, or which choice was picked', () => {
    expect(describeRoll('d20', 17)).toBe('d20: 17')
    expect(describeRoll('pick', 2, 5)).toBe('Picked 2 of 5')
  })
})
