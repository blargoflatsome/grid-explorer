/** The singular of a clock unit: hours → hour, watches → watch. Other words stay as typed. */
export function singularUnit(unit: string): string {
  const word = unit.trim()
  if (/(ch|sh|x|ss)es$/i.test(word)) return word.slice(0, -2)
  if (/[^s]s$/i.test(word)) return word.slice(0, -1)
  return word
}

/** "1 hour", "3 hours". */
export function countUnits(count: number, unit: string): string {
  return `${count} ${Math.abs(count) === 1 ? singularUnit(unit) : unit.trim()}`
}

/** The name of a clock step: "Hour 3", "Watch 2", "Start" for step 0. */
export function stepName(step: number, unit: string): string {
  if (step === 0) return 'Start'
  const singular = singularUnit(unit)
  const name = `${singular.charAt(0).toUpperCase()}${singular.slice(1)}`
  return step < 0 ? `${countUnits(-step, unit)} before the start` : `${name} ${step}`
}
