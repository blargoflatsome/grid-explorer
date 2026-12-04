import type { Direction, EncounterWhen } from '#shared/schemas/grid'

/** Menu labels for the "when" reminder on an encounter or table. */
export const WHEN_LABELS: Record<EncounterWhen, string> = {
  always: 'Always',
  entering: 'On entering',
  clockStep: 'At the end of a clock step here',
}

export const DIRECTION_LABELS: Record<Direction, string> = {
  north: 'North',
  east: 'East',
  south: 'South',
  west: 'West',
}

/** Check results, best first, as the directions and tracking clues use them. */
export const TIERS = [
  { key: 'success', label: 'Success' },
  { key: 'nearMiss', label: 'Near miss' },
  { key: 'failure', label: 'Failure' },
] as const

/** USelect cannot hold an empty value, so "none" stands for it in menus. */
export const NONE = 'none'
