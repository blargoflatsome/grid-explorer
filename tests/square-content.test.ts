import { describe, expect, it } from 'vitest'
import {
  cleanSquare,
  directionIsBlank,
  squareReminders,
  suggestDirectionLine,
} from '#shared/utils/square-content'

describe('directionIsBlank', () => {
  it('is blank with no text or only spaces', () => {
    expect(directionIsBlank(undefined)).toBe(true)
    expect(directionIsBlank({ success: '  ', failure: '' })).toBe(true)
    expect(directionIsBlank({ nearMiss: 'Smoke to the north' })).toBe(false)
  })
})

describe('cleanSquare', () => {
  it('gives nothing when the square matches the grid defaults', () => {
    expect(cleanSquare({}, 'forest')).toBeUndefined()
    expect(cleanSquare({ biomeId: 'forest', title: ' ', links: [] }, 'forest')).toBeUndefined()
  })

  it('keeps a different biome and text with its spaces', () => {
    expect(cleanSquare({ biomeId: 'river', title: ' Ford ' }, 'forest')).toEqual({
      biomeId: 'river',
      title: ' Ford ',
    })
  })

  it('drops blank directions and blank tiers', () => {
    const square = cleanSquare(
      {
        directions: {
          north: { success: '', nearMiss: '' },
          east: { success: 'A lake', nearMiss: ' ', failure: 'Mist' },
        },
      },
      'forest',
    )
    expect(square).toEqual({ directions: { east: { success: 'A lake', failure: 'Mist' } } })
  })
})

describe('suggestDirectionLine', () => {
  it("uses the next square's title when it has one", () => {
    expect(suggestDirectionLine('east', { title: "Isaac Rowe's camp", biomeName: 'Camp' })).toBe(
      "To the east: Isaac Rowe's camp",
    )
  })

  it('falls back to the biome name', () => {
    expect(suggestDirectionLine('north', { title: ' ', biomeName: 'Cursed Lake Shore' })).toBe(
      'To the north: the cursed lake shore',
    )
  })
})

describe('squareReminders', () => {
  const names = { encounter: (id: string) => `E:${id}`, table: (id: string) => `T:${id}` }

  it('lists the encounters and table with the given reminder', () => {
    const square = {
      encounters: [
        { encounterId: 'a', when: 'clockStep' as const },
        { encounterId: 'b', when: 'entering' as const },
        { encounterId: 'c' },
      ],
      encounterTable: { tableId: 't', when: 'clockStep' as const },
    }
    expect(squareReminders(square, 'clockStep', names)).toEqual(['E:a', 'Roll on T:t'])
    expect(squareReminders(square, 'entering', names)).toEqual(['E:b'])
    expect(squareReminders({}, 'always', names)).toEqual([])
  })
})
