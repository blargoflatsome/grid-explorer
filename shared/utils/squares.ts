/**
 * Grid size limits. 26 columns (A to Z) still fit a 1280 px laptop screen beside
 * the square panel at a readable square size; rows scroll.
 */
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
