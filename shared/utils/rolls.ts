import type { Biome, Die, EncounterTable } from '../schemas/library'
import { dieSides, formatRange, inRange, rollDie, type RandomSource } from './dice'

/** How many tables deep a nested roll may go, so a table that points back at itself stops. */
export const MAX_TABLE_DEPTH = 10

/** One roll on one table. */
export interface TableRollStep {
  tableId: string
  tableName: string
  die: Die
  /** The number rolled. For "pick one at random", the entry number. */
  roll: number
  /** The entry's range as shown in the table, such as "1-3". Missing if no entry matched. */
  range?: string
}

export interface TableRoll {
  steps: TableRollStep[]
  /** The encounter the rolls ended on. Missing if a roll matched no entry or went too deep. */
  encounterId?: string
  /** Why no encounter was found, in words. */
  problem?: string
}

/**
 * Rolls on a table, following entries that point to other tables until one gives an encounter.
 * "Pick one at random" picks an entry with equal odds and ignores the ranges.
 */
export function rollTable(
  tableId: string,
  tables: ReadonlyMap<string, EncounterTable>,
  random: RandomSource = Math.random,
): TableRoll {
  const steps: TableRollStep[] = []
  let id = tableId
  for (let depth = 0; depth < MAX_TABLE_DEPTH; depth++) {
    const table = tables.get(id)
    if (!table) return { steps, problem: `There is no table with the id "${id}".` }
    const sides = dieSides(table.die, table.entries.length)
    const roll = rollDie(sides, random)
    const entry =
      table.die === 'pick'
        ? table.entries[roll - 1]
        : table.entries.find((e) => inRange(roll, e.range))
    steps.push({
      tableId: table.id,
      tableName: table.name,
      die: table.die,
      roll,
      range: entry && table.die !== 'pick' ? formatRange(entry.range) : undefined,
    })
    if (!entry) {
      return {
        steps,
        problem: table.entries.length
          ? `No entry in ${table.name} covers a roll of ${roll}.`
          : `${table.name} has no entries.`,
      }
    }
    if (entry.encounterId) return { steps, encounterId: entry.encounterId }
    id = entry.tableId!
  }
  return {
    steps,
    problem: `Stopped after ${MAX_TABLE_DEPTH} tables: a table may point back to itself.`,
  }
}

export interface RuleRoll {
  die: Die
  roll: number
  /** The outcome text for the roll, if one covers it. */
  outcome?: string
}

/**
 * Rolls a biome rule's die. Returns undefined if the rule has no die.
 * For "pick one at random" it picks one of the outcomes.
 */
export function rollRule(
  rule: NonNullable<Biome['rule']>,
  random: RandomSource = Math.random,
): RuleRoll | undefined {
  if (!rule.die) return undefined
  const roll = rollDie(dieSides(rule.die, rule.outcomes.length), random)
  const outcome =
    rule.die === 'pick'
      ? rule.outcomes[roll - 1]
      : rule.outcomes.find((o) => inRange(roll, o.range))
  return { die: rule.die, roll, outcome: outcome?.text }
}

/** "d6: 4" or "Picked 2 of 5", as a roll is shown and logged. */
export function describeRoll(die: Die, roll: number, choices?: number): string {
  return die === 'pick' ? `Picked ${roll}${choices ? ` of ${choices}` : ''}` : `${die}: ${roll}`
}
