import type { LogEntry, TimedEvent, Token } from '../schemas/grid'
import { MAX_COLUMNS, MAX_ROWS, parseSquareLabel, squareLabel } from './squares'

/** An edge of the grid where rows or columns are added or removed. */
export type GridEdge = 'top' | 'bottom' | 'left' | 'right'

export const GRID_EDGES: readonly GridEdge[] = ['top', 'bottom', 'left', 'right']

export interface GridSize {
  columns: number
  rows: number
}

const isColumnEdge = (edge: GridEdge) => edge === 'left' || edge === 'right'

/**
 * The size after adding rows or columns at an edge (a positive count) or removing them
 * (a negative count), or undefined if that goes below 1 or above the size limits.
 */
export function resizedSize(size: GridSize, edge: GridEdge, count: number): GridSize | undefined {
  const next = isColumnEdge(edge)
    ? { columns: size.columns + count, rows: size.rows }
    : { columns: size.columns, rows: size.rows + count }
  if (next.columns < 1 || next.rows < 1 || next.columns > MAX_COLUMNS || next.rows > MAX_ROWS) {
    return undefined
  }
  return next
}

/**
 * Where a square ends up after a resize, or undefined if it is removed or outside the grid.
 * Adding or removing at the top or left moves every square's label.
 */
export function movedLabel(
  label: string,
  size: GridSize,
  edge: GridEdge,
  count: number,
): string | undefined {
  const square = parseSquareLabel(label)
  const next = resizedSize(size, edge, count)
  if (!square || !next) return undefined
  let { column, row } = square
  if (edge === 'left') column += count
  if (edge === 'top') row += count
  if (column < 0 || row < 0 || column >= next.columns || row >= next.rows) return undefined
  return squareLabel(column, row)
}

/** Labels of the rows or columns at an edge that removing `count` of them would take away. */
export function labelsAtEdge(size: GridSize, edge: GridEdge, count = 1): string[] {
  const labels: string[] = []
  const lines = Math.min(count, isColumnEdge(edge) ? size.columns : size.rows)
  for (let i = 0; i < lines; i++) {
    if (isColumnEdge(edge)) {
      const column = edge === 'left' ? i : size.columns - 1 - i
      for (let row = 0; row < size.rows; row++) labels.push(squareLabel(column, row))
    } else {
      const row = edge === 'top' ? i : size.rows - 1 - i
      for (let column = 0; column < size.columns; column++) labels.push(squareLabel(column, row))
    }
  }
  return labels
}

/**
 * Adds or removes rows or columns at an edge, moving square content with its square.
 * Content in removed rows or columns is dropped. Returns undefined if the size is out of limits.
 */
export function resizeSquares<T>(
  squares: Record<string, T>,
  size: GridSize,
  edge: GridEdge,
  count: number,
): { size: GridSize; squares: Record<string, T> } | undefined {
  const next = resizedSize(size, edge, count)
  if (!next) return undefined
  const moved: Record<string, T> = {}
  for (const [label, square] of Object.entries(squares)) {
    const to = movedLabel(label, size, edge, count)
    if (to) moved[to] = square
  }
  return { size: next, squares: moved }
}

/** Where a square ends up after a resize. A square that is removed moves to the nearest one left. */
export function movedOrNearestLabel(
  label: string,
  size: GridSize,
  edge: GridEdge,
  count: number,
): string | undefined {
  const square = parseSquareLabel(label)
  const next = resizedSize(size, edge, count)
  if (!square || !next) return undefined
  let { column, row } = square
  if (edge === 'left') column += count
  if (edge === 'top') row += count
  const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max - 1)
  return squareLabel(clamp(column, next.columns), clamp(row, next.rows))
}

/**
 * Moves tokens with a resize. A token on a removed square moves to the nearest square left.
 * Trail steps, moves and planned moves on removed squares are dropped.
 */
export function resizeTokens(
  tokens: readonly Token[],
  size: GridSize,
  edge: GridEdge,
  count: number,
): Token[] {
  const move = (label: string) => movedLabel(label, size, edge, count)
  return tokens.map((token) => ({
    ...token,
    square: movedOrNearestLabel(token.square, size, edge, count) ?? token.square,
    history: token.history.flatMap((m) => {
      const from = move(m.from)
      const to = move(m.to)
      return from && to ? [{ ...m, from, to }] : []
    }),
    trail: token.trail.flatMap((t) => {
      const square = move(t.square)
      return square ? [{ ...t, square }] : []
    }),
    plannedMove: token.plannedMove ? move(token.plannedMove) : undefined,
  }))
}

/** Moves timed events on squares with a resize. Events on removed squares are dropped. */
export function resizeTimedEvents(
  events: readonly TimedEvent[],
  size: GridSize,
  edge: GridEdge,
  count: number,
): TimedEvent[] {
  return events.flatMap((event) => {
    if (event.target.kind !== 'square') return [event]
    const square = movedLabel(event.target.square, size, edge, count)
    return square ? [{ ...event, target: { kind: 'square' as const, square } }] : []
  })
}

/** Moves the session log's positions with a resize. Positions on removed squares are dropped. */
export function resizeLog(
  log: readonly LogEntry[],
  size: GridSize,
  edge: GridEdge,
  count: number,
): LogEntry[] {
  return log.map((entry) => ({
    ...entry,
    positions: entry.positions.flatMap((p) => {
      const square = movedLabel(p.square, size, edge, count)
      return square ? [{ ...p, square }] : []
    }),
  }))
}
