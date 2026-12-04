import type { Grid, Square } from '../schemas/grid'
import type { Die, EncounterTable } from '../schemas/library'
import { dieSides, formatRange } from './dice'
import { slugify, uniqueSlug } from './slug'

/** An id for a new library item, made from its name and free among `taken`. */
export function newItemId(name: string, taken: Iterable<string>, prefix = ''): string {
  return uniqueSlug(`${prefix}${slugify(name, 'item')}`, taken)
}

/** Ids used by more than one item, each named once. */
export function duplicateIds(items: readonly { id: string }[]): string[] {
  const seen = new Set<string>()
  const repeated = new Set<string>()
  for (const { id } of items) (seen.has(id) ? repeated : seen).add(id)
  return [...repeated]
}

/** Every biome a grid uses: its default biome, its squares and its biome timed events. */
export function biomesInUse(
  grid: Pick<Grid, 'defaultBiomeId' | 'squares' | 'timedEvents'>,
): Set<string> {
  const used = new Set([grid.defaultBiomeId])
  for (const square of Object.values(grid.squares)) if (square.biomeId) used.add(square.biomeId)
  for (const event of grid.timedEvents) {
    if (event.target.kind === 'biome') used.add(event.target.biomeId)
  }
  return used
}

/**
 * A grid's own encounter tables and the library's, by id. If an id is in both, the grid's own
 * table wins.
 */
export function mergeTables(
  gridTables: readonly EncounterTable[],
  libraryTables: readonly EncounterTable[],
): Map<string, EncounterTable> {
  return new Map([...libraryTables, ...gridTables].map((t) => [t.id, t]))
}

/** Squares with a table taken off every square that used it. Squares left empty are dropped. */
export function withoutTable(
  squares: Record<string, Square>,
  tableId: string,
): Record<string, Square> {
  const next: Record<string, Square> = {}
  for (const [label, square] of Object.entries(squares)) {
    if (square.encounterTable?.tableId !== tableId) {
      next[label] = square
      continue
    }
    const { encounterTable: _removed, ...rest } = square
    if (Object.keys(rest).length) next[label] = rest
  }
  return next
}

/**
 * What is wrong with a table's roll ranges: rolls no entry covers, rolls two entries cover and
 * ranges past the die. "Pick one at random" ignores ranges, so it only needs an entry.
 */
export function rangeProblems(table: { die: Die; entries: EncounterTable['entries'] }): string[] {
  if (!table.entries.length) return ['The table has no entries.']
  if (table.die === 'pick') return []
  const sides = dieSides(table.die)
  const problems: string[] = []
  const covers = (roll: number) =>
    table.entries.filter((e) => roll >= e.range.min && roll <= e.range.max).length
  const missing: number[] = []
  const doubled: number[] = []
  for (let roll = 1; roll <= sides; roll++) {
    const count = covers(roll)
    if (count === 0) missing.push(roll)
    if (count > 1) doubled.push(roll)
  }
  if (missing.length) problems.push(`No entry for ${rollList(missing)}.`)
  if (doubled.length) problems.push(`More than one entry for ${rollList(doubled)}.`)
  const over = table.entries.filter((e) => e.range.max > sides)
  if (over.length) {
    problems.push(
      `${over.map((e) => formatRange(e.range)).join(', ')} ${over.length === 1 ? 'goes' : 'go'} past ${table.die}.`,
    )
  }
  return problems
}

/** "3", "1-3" or "1-3, 5" for a sorted list of rolls. */
function rollList(rolls: number[]): string {
  const ranges: { min: number; max: number }[] = []
  for (const roll of rolls) {
    const last = ranges.at(-1)
    if (last && last.max === roll - 1) last.max = roll
    else ranges.push({ min: roll, max: roll })
  }
  return ranges.map(formatRange).join(', ')
}
