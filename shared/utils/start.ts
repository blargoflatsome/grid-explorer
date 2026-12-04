import type { Grid, StartSetup, Token } from '../schemas/grid'
import { resizeTokens, type GridEdge, type GridSize } from './resize'

/** The part of a grid the starting setup reads and puts back. */
export type StartState = Pick<Grid, 'tokens' | 'clock'>

/** A copy of where every token is now, with its trail and history, and the clock step. */
export function saveStart(state: StartState, savedAt = new Date().toISOString()): StartSetup {
  return {
    tokens: JSON.parse(JSON.stringify(state.tokens)) as Token[],
    clockStep: state.clock.current,
    savedAt,
  }
}

/**
 * The tokens and clock put back as they were in the starting setup. Tokens added since are
 * removed and tokens removed since come back. The clock keeps its settings, and its step is
 * never past its length.
 */
export function resetToStart(state: StartState, start: StartSetup): StartState {
  return {
    tokens: JSON.parse(JSON.stringify(start.tokens)) as Token[],
    clock: { ...state.clock, current: Math.min(start.clockStep, state.clock.length) },
  }
}

/** Moves the starting setup's tokens with a resize, as the grid's own tokens move. */
export function resizeStart(
  start: StartSetup | undefined,
  size: GridSize,
  edge: GridEdge,
  count: number,
): StartSetup | undefined {
  return start && { ...start, tokens: resizeTokens(start.tokens, size, edge, count) }
}

/**
 * What a copy of a grid keeps: the prep (squares, tokens, lines, clock settings, tracking,
 * timed events and the starting setup), but not the roll history or the session log.
 * With a starting setup, the copy's tokens and clock step come from it, so it begins at the
 * start; without one, they are copied as they are now.
 */
export function copiedPrep(
  grid: Grid,
): Pick<Grid, 'squares' | 'tokens' | 'lines' | 'clock' | 'tracking' | 'timedEvents' | 'start'> {
  const copy = JSON.parse(JSON.stringify(grid)) as Grid
  const now = copy.start ? resetToStart(copy, copy.start) : copy
  return {
    squares: copy.squares,
    tokens: now.tokens,
    lines: copy.lines,
    clock: now.clock,
    tracking: copy.tracking,
    timedEvents: copy.timedEvents,
    start: copy.start,
  }
}
