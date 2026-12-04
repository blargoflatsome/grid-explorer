import type { TierText, Token, TrackingSettings } from '../schemas/grid'
import type { MonsterType } from '../schemas/library'
import { compassDirection, squareDistance } from './tokens'

/** Where the tracked monsters are, seen from one square. */
export type TrackingSituation = 'onSquare' | 'onTrail' | 'nearby' | 'nowhere'

/** The three check results, best first. */
export const TRACKING_TIERS = ['success', 'nearMiss', 'failure'] as const
export type TrackingTier = (typeof TRACKING_TIERS)[number]

/** What a failed tracking check shows unless a square says otherwise. */
export const FAILURE_TEXT = 'Nothing readable.'

/** The roll totals of each tier: Success from the DC up, Near miss the width below it. */
export function tierRanges(settings: TrackingSettings): Record<TrackingTier, string> {
  const { dc, nearMissWidth } = settings
  const nearLow = dc - nearMissWidth
  return {
    success: `${dc} or higher`,
    nearMiss:
      nearMissWidth > 0 ? (nearLow === dc - 1 ? `${nearLow}` : `${nearLow} to ${dc - 1}`) : 'none',
    failure: `${nearLow - 1} or lower`,
  }
}

/** The tier a roll total falls in. */
export function tierFor(total: number, settings: TrackingSettings): TrackingTier {
  if (total >= settings.dc) return 'success'
  if (total >= settings.dc - settings.nearMissWidth) return 'nearMiss'
  return 'failure'
}

/** The situation of one monster type at a square, with the values its clue text can use. */
export interface TrackingReading {
  situation: TrackingSituation
  /** Clock steps since the freshest trail step here was left. */
  age?: number
  /** Toward the next trail step or the monster. */
  direction?: string
  /** How many monsters (on the square or nearby) or trails (here) it counts. */
  count: number
}

/**
 * Reads where the copies of one monster type are, seen from a square: on it, on a trail they
 * left across it, within the type's near distance (diagonals count), or nowhere near.
 */
export function readTracking(
  square: string,
  tokens: readonly Token[],
  type: Pick<MonsterType, 'id' | 'nearDistance'>,
  current: number,
): TrackingReading {
  const copies = tokens.filter((t) => t.kind === 'monster' && t.typeId === type.id)

  const here = copies.filter((t) => t.square === square)
  if (here.length) return { situation: 'onSquare', count: here.length }

  // The freshest trail step on this square, from any copy.
  let freshest: { step: number; toward: string } | undefined
  let trails = 0
  for (const t of copies) {
    let crossed = false
    t.trail.forEach((step, i) => {
      if (step.square !== square) return
      crossed = true
      if (freshest && freshest.step >= step.step) return
      freshest = { step: step.step, toward: t.trail[i + 1]?.square ?? t.square }
    })
    if (crossed) trails++
  }
  if (freshest) {
    return {
      situation: 'onTrail',
      age: current - freshest.step,
      direction: compassDirection(square, freshest.toward),
      count: trails,
    }
  }

  const near = copies
    .map((t) => ({ t, distance: squareDistance(square, t.square) ?? Infinity }))
    .filter((n) => n.distance <= type.nearDistance)
    .sort((a, b) => a.distance - b.distance)
  if (near.length) {
    return {
      situation: 'nearby',
      direction: compassDirection(square, near[0]!.t.square),
      count: near.length,
    }
  }

  return { situation: 'nowhere', count: 0 }
}

/** Fills {age}, {direction} and {count} in clue text. Missing values read as "unknown". */
export function fillClue(text: string, reading: TrackingReading): string {
  const values: Record<string, string> = {
    age: reading.age === undefined ? 'unknown' : String(reading.age),
    direction: reading.direction ?? 'nowhere clear',
    count: String(reading.count),
  }
  return text.replace(/\{(age|direction|count)\}/g, (_, key: string) => values[key] ?? '')
}

/**
 * The text of each tier for one monster type at a square: the type's clue for the situation,
 * replaced by any tier the square sets, each with the biome's note added.
 */
export function trackingClues(
  reading: TrackingReading,
  type: Pick<MonsterType, 'clues'>,
  overrides: TierText = {},
  biomeNote?: string,
): Record<TrackingTier, string> {
  const clue = type.clues[reading.situation]
  const base: Record<TrackingTier, string> = {
    success: fillClue(clue.success, reading),
    nearMiss: fillClue(clue.nearMiss, reading),
    failure: FAILURE_TEXT,
  }
  const note = biomeNote?.trim()
  const result = {} as Record<TrackingTier, string>
  for (const tier of TRACKING_TIERS) {
    const own = overrides[tier]?.trim()
    const text = own ? fillClue(own, reading) : base[tier]
    result[tier] = note ? `${text}\n${note}` : text
  }
  return result
}

/** The monster types with at least one copy on the grid, in library order. */
export function trackedTypes<T extends Pick<MonsterType, 'id'>>(
  types: readonly T[],
  tokens: readonly Token[],
): T[] {
  const placed = new Set(tokens.filter((t) => t.kind === 'monster').map((t) => t.typeId))
  return types.filter((type) => placed.has(type.id))
}
