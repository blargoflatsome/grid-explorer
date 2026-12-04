import { describe, expect, it } from 'vitest'
import type { EncounterTable } from '#shared/schemas/library'
import {
  biomesInUse,
  duplicateIds,
  mergeTables,
  newItemId,
  rangeProblems,
  withoutTable,
} from '#shared/utils/library'

const table = (id: string, fields: Partial<EncounterTable> = {}): EncounterTable => ({
  id,
  name: id,
  die: 'd6',
  entries: [],
  links: [],
  ...fields,
})

const entry = (min: number, max: number) => ({ range: { min, max }, encounterId: 'e' })

describe('newItemId', () => {
  it('makes an id from the name that is not taken', () => {
    expect(newItemId('Dark Forest', [])).toBe('dark-forest')
    expect(newItemId('Dark Forest', ['dark-forest'])).toBe('dark-forest-2')
  })

  it('adds a prefix and falls back when the name has no letters', () => {
    expect(newItemId('Bandits', [], 'grid-')).toBe('grid-bandits')
    expect(newItemId('!!!', [])).toBe('item')
  })
})

describe('duplicateIds', () => {
  it('names each repeated id once', () => {
    expect(duplicateIds([{ id: 'a' }, { id: 'b' }, { id: 'a' }, { id: 'a' }])).toEqual(['a'])
    expect(duplicateIds([{ id: 'a' }, { id: 'b' }])).toEqual([])
  })
})

describe('biomesInUse', () => {
  it('finds the default biome, square biomes and biome timed events', () => {
    const used = biomesInUse({
      defaultBiomeId: 'forest',
      squares: { A1: { biomeId: 'swamp' }, B1: { title: 'Camp' } },
      timedEvents: [
        { id: 'e1', step: 2, note: 'Fog', target: { kind: 'biome', biomeId: 'river' } },
        { id: 'e2', step: 3, note: 'Wolf', target: { kind: 'square', square: 'A1' } },
      ],
    })
    expect([...used].sort()).toEqual(['forest', 'river', 'swamp'])
  })
})

describe('mergeTables', () => {
  it('lists both, with the grid’s own table winning a shared id', () => {
    const merged = mergeTables(
      [table('mine'), table('shared', { name: 'Grid copy' })],
      [table('shared'), table('wild')],
    )
    expect([...merged.keys()].sort()).toEqual(['mine', 'shared', 'wild'])
    expect(merged.get('shared')?.name).toBe('Grid copy')
  })
})

describe('withoutTable', () => {
  it('takes the table off squares and drops squares left empty', () => {
    const squares = {
      A1: { encounterTable: { tableId: 'wild' } },
      B1: { title: 'Camp', encounterTable: { tableId: 'wild', when: 'always' as const } },
      C1: { encounterTable: { tableId: 'other' } },
    }
    expect(withoutTable(squares, 'wild')).toEqual({
      B1: { title: 'Camp' },
      C1: { encounterTable: { tableId: 'other' } },
    })
  })
})

describe('rangeProblems', () => {
  it('accepts ranges that cover the die once each', () => {
    expect(rangeProblems({ die: 'd4', entries: [entry(1, 2), entry(3, 4)] })).toEqual([])
  })

  it('names missing, doubled and too-high rolls', () => {
    expect(rangeProblems({ die: 'd6', entries: [entry(1, 3), entry(3, 4), entry(6, 8)] })).toEqual([
      'No entry for 5.',
      'More than one entry for 3.',
      '6-8 goes past d6.',
    ])
  })

  it('groups missing rolls into ranges', () => {
    expect(rangeProblems({ die: 'd8', entries: [entry(3, 3), entry(6, 6)] })).toEqual([
      'No entry for 1-2, 4-5, 7-8.',
    ])
  })

  it('needs entries, but no ranges for pick one at random', () => {
    expect(rangeProblems({ die: 'pick', entries: [] })).toEqual(['The table has no entries.'])
    expect(rangeProblems({ die: 'pick', entries: [entry(9, 9)] })).toEqual([])
  })
})
