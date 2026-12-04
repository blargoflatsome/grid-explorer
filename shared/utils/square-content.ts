import type { Direction, DirectionText, EncounterWhen, Square } from '../schemas/grid'

const isBlank = (text: string | undefined) => !text?.trim()

/** True when a direction has no text in any tier. */
export function directionIsBlank(text: DirectionText | undefined): boolean {
  return !text || (isBlank(text.success) && isBlank(text.nearMiss) && isBlank(text.failure))
}

/**
 * A square with blank fields left out, or undefined if nothing differs from the grid's defaults.
 * Text keeps its spaces; only text that is all blank is dropped.
 */
export function cleanSquare(square: Square, defaultBiomeId: string): Square | undefined {
  const clean: Square = {}
  if (square.biomeId && square.biomeId !== defaultBiomeId) clean.biomeId = square.biomeId
  for (const key of ['title', 'writeUp', 'notes'] as const) {
    if (!isBlank(square[key])) clean[key] = square[key]
  }
  if (square.marker) clean.marker = square.marker
  if (square.encounters?.length) clean.encounters = square.encounters
  if (square.encounterTable) clean.encounterTable = square.encounterTable
  if (square.links?.length) clean.links = square.links

  const directions: Square['directions'] = {}
  for (const [direction, text] of Object.entries(square.directions ?? {}) as [
    Direction,
    DirectionText,
  ][]) {
    if (directionIsBlank(text)) continue
    const tiers: DirectionText = {}
    for (const tier of ['success', 'nearMiss', 'failure'] as const) {
      if (!isBlank(text[tier])) tiers[tier] = text[tier]
    }
    directions[direction] = tiers
  }
  if (Object.keys(directions).length) clean.directions = directions

  return Object.keys(clean).length ? clean : undefined
}

/**
 * A starter line for a direction, from the next square's title or biome:
 * "To the east: Isaac Rowe's camp" or "To the east: the cursed lake shore".
 */
export function suggestDirectionLine(
  direction: Direction,
  next: { title?: string; biomeName: string },
): string {
  const what = next.title?.trim() || `the ${next.biomeName.toLowerCase()}`
  return `To the ${direction}: ${what}`
}

/**
 * The reminders a square gives at one moment ("on entering", "at the end of a clock step
 * here"): the titles of its encounters and a line for its table. The app never rolls for you.
 */
export function squareReminders(
  square: Square,
  when: EncounterWhen,
  names: { encounter: (id: string) => string; table: (id: string) => string },
): string[] {
  return [
    ...(square.encounters ?? [])
      .filter((e) => e.when === when)
      .map((e) => names.encounter(e.encounterId)),
    ...(square.encounterTable?.when === when
      ? [`Roll on ${names.table(square.encounterTable.tableId)}`]
      : []),
  ]
}
