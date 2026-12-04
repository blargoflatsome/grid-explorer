import { describe, expect, it } from 'vitest'
import { countUnits, singularUnit, stepName } from '#shared/utils/clock'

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
