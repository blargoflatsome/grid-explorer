/** Grid size limits: columns A to Z. Grids wider or taller than the screen scroll. */
export const MAX_COLUMNS = 26
export const MAX_ROWS = 40

/** Column letter for a zero-based column index: 0 → A, 25 → Z. */
export function columnLabel(column: number): string {
  if (!Number.isInteger(column) || column < 0 || column >= MAX_COLUMNS) {
    throw new RangeError(`Column must be 0 to ${MAX_COLUMNS - 1}, got ${column}`)
  }
  return String.fromCharCode(65 + column)
}

/** Chessboard label for zero-based column and row: (0, 0) → A1, the top left square. */
export function squareLabel(column: number, row: number): string {
  if (!Number.isInteger(row) || row < 0 || row >= MAX_ROWS) {
    throw new RangeError(`Row must be 0 to ${MAX_ROWS - 1}, got ${row}`)
  }
  return `${columnLabel(column)}${row + 1}`
}

/** Zero-based column and row for a label such as B3, or undefined if it is not a square label. */
export function parseSquareLabel(label: string): { column: number; row: number } | undefined {
  const match = /^([A-Z])([1-9]\d?)$/.exec(label)
  if (!match) return undefined
  const column = match[1]!.charCodeAt(0) - 65
  const row = Number(match[2]) - 1
  if (column >= MAX_COLUMNS || row >= MAX_ROWS) return undefined
  return { column, row }
}

/** Steps for each direction: north is up, toward row 1. */
const STEPS = {
  north: { column: 0, row: -1 },
  east: { column: 1, row: 0 },
  south: { column: 0, row: 1 },
  west: { column: -1, row: 0 },
} as const

/** The next square in a direction, or undefined at the grid edge. */
export function neighbourLabel(
  label: string,
  direction: keyof typeof STEPS,
  columns: number,
  rows: number,
): string | undefined {
  const square = parseSquareLabel(label)
  if (!square) return undefined
  const column = square.column + STEPS[direction].column
  const row = square.row + STEPS[direction].row
  if (column < 0 || row < 0 || column >= columns || row >= rows) return undefined
  return squareLabel(column, row)
}

/** Every square in the rectangle with two squares as opposite corners, row by row. */
export function squaresBetween(from: string, to: string): string[] {
  const a = parseSquareLabel(from)
  const b = parseSquareLabel(to)
  if (!a || !b) return []
  const labels: string[] = []
  for (let row = Math.min(a.row, b.row); row <= Math.max(a.row, b.row); row++) {
    for (
      let column = Math.min(a.column, b.column);
      column <= Math.max(a.column, b.column);
      column++
    ) {
      labels.push(squareLabel(column, row))
    }
  }
  return labels
}
