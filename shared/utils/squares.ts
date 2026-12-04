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
