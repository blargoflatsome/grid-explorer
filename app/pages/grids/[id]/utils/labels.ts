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

/** USelect cannot hold an empty value, so "none" stands for it in menus. */
export const NONE = 'none'
