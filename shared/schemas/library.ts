import { z } from 'zod'
import { MONSTER_ICON_IDS } from '../utils/monster-icons'

// Library files: the reusable pieces every grid draws from.
// Each file is { version, items }. Bump the version and add an upgrade step
// when a schema changes, so older data folders keep loading.
export const LIBRARY_FILE_VERSION = 2

/**
 * Upgrades an older library file to the current version, one step at a time, before its
 * schema checks it. Files of an unknown version pass through and fail the check.
 */
export function upgradeLibraryFile(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw
  let file = raw as Record<string, unknown>
  // 1 → 2: monster types lose their copy limit (maxCount) and may have an icon.
  if (file.version === 1) {
    const items = Array.isArray(file.items) ? file.items : []
    file = {
      ...file,
      version: 2,
      items: items.map((item: unknown) => {
        if (!item || typeof item !== 'object') return item
        const { maxCount: _dropped, ...rest } = item as Record<string, unknown>
        return rest
      }),
    }
  }
  return file
}

const id = z.string().min(1)
export const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a hex color such as #4a7c3f')
const color = colorSchema

export const linkSchema = z.object({
  label: z.string().min(1),
  url: z.url(),
})

export const dieSchema = z.enum(['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100', 'pick'])

/** An inclusive roll range, such as 1-3. */
export const rollRangeSchema = z
  .object({ min: z.int().min(1), max: z.int().min(1) })
  .refine((r) => r.min <= r.max, 'min must not be above max')

export const biomeSchema = z.object({
  id,
  name: z.string().min(1),
  color,
  description: z.string().default(''),
  /** A reminder plus an optional roll, shown with a Roll button in Run mode. */
  rule: z
    .object({
      reminder: z.string().min(1),
      die: dieSchema.optional(),
      outcomes: z.array(z.object({ range: rollRangeSchema, text: z.string().min(1) })).default([]),
    })
    .optional(),
  /**
   * Offered as the biome for every square of a new grid. Off for spot features
   * such as a road or a camp. Optional, so older library files still load.
   */
  canFillGrid: z.boolean().default(true),
  /** Added to every tracking tier on squares of this biome. */
  trackingNote: z.string().optional(),
  links: z.array(linkSchema).default([]),
})

export const encounterSchema = z.object({
  id,
  title: z.string().min(1),
  description: z.string().default(''),
  monsterTypeId: id.optional(),
  links: z.array(linkSchema).default([]),
})

export const encounterTableEntrySchema = z
  .object({
    range: rollRangeSchema,
    encounterId: id.optional(),
    /** Points to another table for nested rolls. */
    tableId: id.optional(),
  })
  .refine(
    (e) => Boolean(e.encounterId) !== Boolean(e.tableId),
    'An entry needs an encounter or a table, not both',
  )

export const encounterTableSchema = z.object({
  id,
  name: z.string().min(1),
  die: dieSchema,
  entries: z.array(encounterTableEntrySchema),
  links: z.array(linkSchema).default([]),
})

const clueTiers = z.object({ success: z.string(), nearMiss: z.string() })

export const monsterTypeSchema = z.object({
  id,
  name: z.string().min(1),
  /** Marker letters shown on the token, such as W. Copies are numbered W1, W2… */
  letters: z.string().min(1).max(3),
  color,
  /** Shown on its tokens in place of the letters. */
  icon: z.enum(MONSTER_ICON_IDS).optional(),
  leavesTrail: z.boolean().default(true),
  /** Tracking range: how many squares away counts as "next to the monster". Diagonals count. */
  nearDistance: z.int().min(1).default(1),
  /** Clue text by situation. {age}, {direction} and {count} are filled in by the app. */
  clues: z.object({
    onSquare: clueTiers,
    onTrail: clueTiers,
    nearby: clueTiers,
    nowhere: clueTiers,
  }),
  links: z.array(linkSchema).default([]),
})

export const lineStyleSchema = z.object({
  id,
  name: z.string().min(1),
  color,
  width: z.number().positive(),
  pattern: z.enum(['solid', 'dashed', 'dotted']),
  /** Optional label drawn along the line. */
  label: z.string().optional(),
  /** Shown in the panel of every square the line crosses. */
  note: z.string().optional(),
})

const libraryFile = <T extends z.ZodType>(item: T) =>
  z.object({ version: z.literal(LIBRARY_FILE_VERSION), items: z.array(item) })

export const libraryFileSchemas = {
  biomes: libraryFile(biomeSchema),
  encounters: libraryFile(encounterSchema),
  'encounter-tables': libraryFile(encounterTableSchema),
  monsters: libraryFile(monsterTypeSchema),
  'line-styles': libraryFile(lineStyleSchema),
} as const

/**
 * An exported library file: one or more items of one kind, saying which kind they are so
 * the file can be imported again on any laptop.
 */
export const libraryExportSchema = z.discriminatedUnion('kind', [
  libraryFileSchemas.biomes.extend({ kind: z.literal('biomes') }),
  libraryFileSchemas.encounters.extend({ kind: z.literal('encounters') }),
  libraryFileSchemas['encounter-tables'].extend({ kind: z.literal('encounter-tables') }),
  libraryFileSchemas.monsters.extend({ kind: z.literal('monsters') }),
  libraryFileSchemas['line-styles'].extend({ kind: z.literal('line-styles') }),
])

export type LibraryExport = z.infer<typeof libraryExportSchema>

export type LibraryKind = keyof typeof libraryFileSchemas
export const libraryKinds = Object.keys(libraryFileSchemas) as LibraryKind[]

export function isLibraryKind(value: unknown): value is LibraryKind {
  return typeof value === 'string' && value in libraryFileSchemas
}

export type Link = z.infer<typeof linkSchema>
export type Die = z.infer<typeof dieSchema>
export type RollRange = z.infer<typeof rollRangeSchema>
export type Biome = z.infer<typeof biomeSchema>
export type Encounter = z.infer<typeof encounterSchema>
export type EncounterTable = z.infer<typeof encounterTableSchema>
export type MonsterType = z.infer<typeof monsterTypeSchema>
export type LineStyle = z.infer<typeof lineStyleSchema>
export type LibraryFile<K extends LibraryKind> = z.infer<(typeof libraryFileSchemas)[K]>
