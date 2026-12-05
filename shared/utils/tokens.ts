import { PARTY_TOKEN_ID, type Token, type TrailStep } from '../schemas/grid'
import type { MonsterType } from '../schemas/library'
import { parseSquareLabel } from './squares'

/** What a token looks like and is called on the grid. */
export interface TokenLook {
  name: string
  letters: string
  color: string
  /** A monster type's icon, shown in place of the letters. */
  icon?: string
}

export const PARTY_LOOK: TokenLook = { name: 'Party', letters: 'P', color: '#f2ead3' }
const UNKNOWN_COLOR = '#a8a29e'

/** A token's name, letters and color. Monster tokens take theirs from the library type. */
export function tokenLook(token: Token, types: ReadonlyMap<string, MonsterType>): TokenLook {
  if (token.kind === 'party') return PARTY_LOOK
  if (token.kind === 'monster') {
    const type = token.typeId ? types.get(token.typeId) : undefined
    const n = token.number ?? 1
    return type
      ? {
          name: `${type.name} ${n}`,
          letters: `${type.letters}${n}`,
          color: type.color,
          icon: type.icon,
        }
      : { name: `Unknown monster ${n}`, letters: `?${n}`, color: UNKNOWN_COLOR }
  }
  return {
    name: token.name ?? 'Token',
    letters: token.letters ?? '?',
    color: token.color ?? UNKNOWN_COLOR,
  }
}

/** The party token, if the grid has one. */
export function partyToken(tokens: readonly Token[]): Token | undefined {
  return tokens.find((t) => t.id === PARTY_TOKEN_ID)
}

/** The lowest free copy number for a monster type. There is no limit to how many are placed. */
export function nextMonsterNumber(tokens: readonly Token[], typeId: string): number {
  const used = new Set(tokens.filter((t) => t.typeId === typeId).map((t) => t.number))
  let n = 1
  while (used.has(n)) n++
  return n
}

/** Squares between two squares, where a diagonal step counts as one. */
export function squareDistance(from: string, to: string): number | undefined {
  const a = parseSquareLabel(from)
  const b = parseSquareLabel(to)
  if (!a || !b) return undefined
  return Math.max(Math.abs(a.column - b.column), Math.abs(a.row - b.row))
}

const COMPASS = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
] as const
export type Compass = (typeof COMPASS)[number]

/** The 8-point compass direction from one square toward another. North is toward row 1. */
export function compassDirection(from: string, to: string): Compass | undefined {
  const a = parseSquareLabel(from)
  const b = parseSquareLabel(to)
  if (!a || !b) return undefined
  const east = b.column - a.column
  const north = a.row - b.row
  if (!east && !north) return undefined
  const degrees = (Math.atan2(east, north) * 180) / Math.PI
  return COMPASS[Math.round(((degrees + 360) % 360) / 45) % 8]
}

/** "3 squares north-east", "1 square east" or "on the same square". */
export function describeOffset(from: string, to: string): string {
  const distance = squareDistance(from, to)
  const direction = compassDirection(from, to)
  if (distance === undefined) return ''
  if (!direction) return 'on the same square'
  return `${distance} ${distance === 1 ? 'square' : 'squares'} ${direction}`
}

/**
 * Moves a token, adding the move to its history. If it leaves a trail, the square it left
 * joins the trail, stamped with the clock step. Reaching its planned square clears the plan.
 */
export function moveToken(token: Token, to: string, step: number, leavesTrail: boolean): Token {
  if (token.square === to) return token
  return {
    ...token,
    square: to,
    history: [...token.history, { from: token.square, to, step }],
    trail: leavesTrail ? [...token.trail, { square: token.square, step }] : token.trail,
    plannedMove: token.plannedMove === to ? undefined : token.plannedMove,
  }
}

/**
 * Moves every token with a planned move to its planned square, stamped with the given clock
 * step, and clears the plans. Used when the clock moves on.
 */
export function applyPlannedMoves(
  tokens: readonly Token[],
  step: number,
  leavesTrail: (token: Token) => boolean,
): Token[] {
  return tokens.map((t) =>
    t.plannedMove
      ? { ...moveToken(t, t.plannedMove, step, leavesTrail(t)), plannedMove: undefined }
      : t,
  )
}

/**
 * Stamps a trail laid by hand, oldest square first: the last square is one clock step
 * before now and each square before it one step older.
 */
export function stampTrail(squares: readonly string[], current: number): TrailStep[] {
  return squares.map((square, i) => ({ square, step: current - (squares.length - i) }))
}

/**
 * Undoes a token's moves made at one clock step: it goes back to where it was before the
 * first of them, and the trail squares those moves left are removed.
 */
export function undoMovesAt(token: Token, step: number): Token {
  const first = token.history.findIndex((m) => m.step === step)
  if (first === -1) return token
  return {
    ...token,
    square: token.history[first]!.from,
    history: token.history.filter((m) => m.step !== step),
    trail: token.trail.filter((t) => t.step !== step),
  }
}
