import type { Die, RollRange } from '../schemas/library'

/** A number in [0, 1), like Math.random. Passed in so tests can fix the result. */
export type RandomSource = () => number

/**
 * Number of sides for a die. "pick" means one entry at random,
 * so its size is the number of entries in the table.
 */
export function dieSides(die: Die, entryCount = 0): number {
  if (die === 'pick') return entryCount
  return Number(die.slice(1))
}

/** Rolls 1 to sides. Returns 0 when there is nothing to roll. */
export function rollDie(sides: number, random: RandomSource = Math.random): number {
  if (sides < 1) return 0
  return Math.floor(random() * sides) + 1
}

export function inRange(value: number, range: RollRange): boolean {
  return value >= range.min && value <= range.max
}

/** "3" or "1-3", as shown in tables. */
export function formatRange(range: RollRange): string {
  return range.min === range.max ? String(range.min) : `${range.min}-${range.max}`
}
