import { describe, expect, it } from 'vitest'
import { dieSides, formatRange, inRange, rollDie } from '#shared/utils/dice'

describe('dieSides', () => {
  it('reads the number from the die name', () => {
    expect(dieSides('d6')).toBe(6)
    expect(dieSides('d100')).toBe(100)
  })

  it('uses the entry count for "pick one at random"', () => {
    expect(dieSides('pick', 5)).toBe(5)
  })
})

describe('rollDie', () => {
  it('gives 1 for the lowest random value and the top side for the highest', () => {
    expect(rollDie(6, () => 0)).toBe(1)
    expect(rollDie(6, () => 0.9999)).toBe(6)
  })

  it('gives 0 when there is nothing to roll', () => {
    expect(rollDie(0, () => 0.5)).toBe(0)
  })
})

describe('ranges', () => {
  it('includes both ends', () => {
    expect(inRange(1, { min: 1, max: 3 })).toBe(true)
    expect(inRange(3, { min: 1, max: 3 })).toBe(true)
    expect(inRange(4, { min: 1, max: 3 })).toBe(false)
  })

  it('formats single values and spans', () => {
    expect(formatRange({ min: 4, max: 4 })).toBe('4')
    expect(formatRange({ min: 1, max: 3 })).toBe('1-3')
  })
})
