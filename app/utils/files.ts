/** Saves data as a JSON file through the browser's download. */
export function downloadJson(fileName: string, data: unknown): void {
  const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

/** Reads a chosen file as JSON. Throws a readable error if it isn't JSON. */
export async function readJsonFile(file: File): Promise<unknown> {
  try {
    return JSON.parse(await file.text())
  } catch {
    throw new Error(`${file.name} is not a JSON file.`)
  }
}

/** Library item kinds in words, for messages: one, then more than one. */
export const KIND_NAMES = {
  biomes: ['biome', 'biomes'],
  encounters: ['encounter', 'encounters'],
  'encounter-tables': ['encounter table', 'encounter tables'],
  monsters: ['monster type', 'monster types'],
  'line-styles': ['line style', 'line styles'],
} as const

/** "1 biome", "3 biomes". */
export function countKind(kind: keyof typeof KIND_NAMES, count: number): string {
  return `${count} ${KIND_NAMES[kind][count === 1 ? 0 : 1]}`
}
