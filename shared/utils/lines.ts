import type { Line, Point } from '../schemas/grid'
import type { GridEdge, GridSize } from './resize'
import { squareLabel } from './squares'

/** Points snap to square centres, edges and corners: every half square. */
const SNAP = 0.5
/** Free points keep this many decimals, so files stay small. */
const FREE_DECIMALS = 2

/** A point snapped to the nearest square centre, edge or corner, or rounded when drawing freely. */
export function snapPoint(point: Point, free = false): Point {
  if (free) {
    const round = (n: number) => Number(n.toFixed(FREE_DECIMALS))
    return { x: round(point.x), y: round(point.y) }
  }
  const snap = (n: number) => Math.round(n / SNAP) * SNAP
  return { x: snap(point.x), y: snap(point.y) }
}

export function samePoint(a: Point | undefined, b: Point | undefined): boolean {
  return Boolean(a && b && a.x === b.x && a.y === b.y)
}

/** The centre of a square, by zero-based column and row. */
export function squareCentre(column: number, row: number): Point {
  return { x: column + 0.5, y: row + 0.5 }
}

const EPSILON = 1e-9

/** The columns (or rows) a coordinate lies in. On a boundary it touches both sides. */
function cellsAt(n: number): number[] {
  const nearest = Math.round(n)
  return Math.abs(n - nearest) < EPSILON ? [nearest - 1, nearest] : [Math.floor(n)]
}

/** How finely a segment is sampled, in squares. */
const SAMPLE = 0.05

/**
 * Labels of the squares a line crosses or runs along, in the order it reaches them.
 * Parts off the grid are ignored.
 */
export function squaresCrossed(points: readonly Point[], size: GridSize): string[] {
  const found = new Set<string>()
  const add = (p: Point) => {
    for (const column of cellsAt(p.x)) {
      for (const row of cellsAt(p.y)) {
        if (column >= 0 && row >= 0 && column < size.columns && row < size.rows) {
          found.add(squareLabel(column, row))
        }
      }
    }
  }
  points.forEach((a, i) => {
    const b = points[i + 1]
    if (!b) return add(a)
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / SAMPLE))
    for (let s = 0; s < steps; s++) {
      add({ x: a.x + ((b.x - a.x) * s) / steps, y: a.y + ((b.y - a.y) * s) / steps })
    }
  })
  return [...found]
}

/**
 * Moves lines with a resize: adding or removing at the left or top shifts every point.
 * Lines are never cut, since they may run off the grid.
 */
export function resizeLines(lines: readonly Line[], edge: GridEdge, count: number): Line[] {
  if (edge !== 'left' && edge !== 'top') return [...lines]
  return lines.map((line) => ({
    ...line,
    points: line.points.map((p) =>
      edge === 'left' ? { x: p.x + count, y: p.y } : { x: p.x, y: p.y + count },
    ),
  }))
}
