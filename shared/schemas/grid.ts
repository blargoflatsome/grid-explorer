import { z } from 'zod'
import { MAX_COLUMNS, MAX_ROWS } from '../utils/squares'
import { colorSchema, encounterTableSchema, linkSchema } from './library'

// One grid file: grids/<id>.json in the data folder.
// Bump the version and add an upgrade step when the format changes.
export const GRID_FILE_VERSION = 3

/**
 * Upgrades an older grid file to the current version, one step at a time, before gridSchema
 * checks it. Files of an unknown version pass through and fail the check.
 */
export function upgradeGridFile(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw
  let file = raw as Record<string, unknown>
  // 1 → 2: Run mode and everything after it. The new fields have defaults.
  if (file.version === 1) file = { ...file, version: 2 }
  // 2 → 3: tokens can no longer be hidden. Hidden tokens show again; the old field is dropped.
  if (file.version === 2) file = { ...file, version: 3 }
  return file
}

/** Lower-case letters, digits and single dashes. Also the file name. */
export const gridIdSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Not a valid grid id')

/** Chessboard label such as A1 or Z40. */
export const squareKeySchema = z.string().regex(/^[A-Z][1-9]\d?$/, 'Not a square label')

/** When the app reminds you of an encounter or table on a square. It never rolls for you. */
export const encounterWhenSchema = z.enum(['always', 'entering', 'clockStep'])

/** Symbols that can be shown on a square. Labels and symbols are in shared/utils/markers.ts. */
export const markerSchema = z.enum(['encounter', 'interest', 'danger', 'blocked'])

export const directionSchema = z.enum(['north', 'east', 'south', 'west'])

/** Text for each check result: Success, Near miss and Failure. Blank tiers are left out. */
export const tierTextSchema = z.object({
  success: z.string().optional(),
  nearMiss: z.string().optional(),
  failure: z.string().optional(),
})

/** What the party learns exploring one direction, by check result. */
export const directionTextSchema = tierTextSchema

/**
 * What is set on one square. Every field is optional and blank ones are left out,
 * so only squares that differ from the grid's defaults are stored.
 */
export const squareSchema = z.object({
  biomeId: z.string().min(1).optional(),
  /** Short name shown on the square. */
  title: z.string().max(80).optional(),
  writeUp: z.string().optional(),
  marker: markerSchema.optional(),
  /** Story options for this square: in Run mode you pick which one happens. */
  encounters: z
    .array(z.object({ encounterId: z.string().min(1), when: encounterWhenSchema.optional() }))
    .optional(),
  encounterTable: z
    .object({ tableId: z.string().min(1), when: encounterWhenSchema.optional() })
    .optional(),
  /** DM-only notes, editable in both modes. */
  notes: z.string().optional(),
  links: z.array(linkSchema).optional(),
  directions: z.partialRecord(directionSchema, directionTextSchema).optional(),
  /** Tracking tiers this square replaces with its own text, such as a planted false lead. */
  tracking: tierTextSchema.optional(),
})

/**
 * A point on the grid in square units from the top-left corner of A1: (0.5, 0.5) is the centre
 * of A1. Points can lie off the grid, so lines can run off its edge.
 */
export const pointSchema = z.object({ x: z.number(), y: z.number() })

/** A line drawn over the grid in a library line style, such as a road or a river. */
export const lineSchema = z.object({
  id: z.string().min(1),
  styleId: z.string().min(1),
  points: z.array(pointSchema).min(2),
})

/** The grid's tracking check: Success at the DC or higher, Near miss within the width below. */
export const trackingSettingsSchema = z.object({
  dc: z.int().min(1).max(40).default(13),
  nearMissWidth: z.int().min(0).max(20).default(4),
})

/** How many rolls the grid keeps in its history. */
export const ROLL_HISTORY_LIMIT = 50

/** One roll or pick made in Run mode, newest last. */
export const rollRecordSchema = z.object({
  at: z.iso.datetime(),
  square: squareKeySchema.optional(),
  /** What was rolled or picked, such as "Wilderness, d6: 4". */
  title: z.string(),
  /** What came of it, such as "Wolf pack: Wolves close in." */
  result: z.string(),
  /** The clock step it was made at. Rolls made before the clock existed have none. */
  step: z.int().optional(),
})

/**
 * The session clock: a row of boxes in a unit you name. `current` is how many steps have
 * passed, from 0 (the start) to `length`.
 */
export const clockSchema = z.object({
  unit: z.string().trim().min(1).max(20).default('hours'),
  length: z.int().min(1).max(100).default(12),
  current: z.int().min(0).default(0),
  /** An optional final box, such as "Dusk", with what happens when the clock reaches it. */
  deadline: z
    .object({ label: z.string().trim().min(1).max(40), note: z.string().default('') })
    .optional(),
})

/** What a timed event is tied to: one square, every square of a biome, or a token. */
export const timedEventTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('square'), square: squareKeySchema }),
  z.object({ kind: z.literal('biome'), biomeId: z.string().min(1) }),
  z.object({ kind: z.literal('token'), tokenId: z.string().min(1) }),
])

/** A note shown when the clock reaches a step, such as "Hour 6: a second wolf arrives at F1". */
export const timedEventSchema = z.object({
  id: z.string().min(1),
  step: z.int().min(1).max(100),
  note: z.string().trim().min(1, 'Write what happens').max(500),
  target: timedEventTargetSchema,
})

/** Where a token was at the end of a clock step. The name is kept in case the token goes. */
export const loggedPositionSchema = z.object({
  tokenId: z.string().min(1),
  name: z.string(),
  square: squareKeySchema,
})

/** The session log: one entry per finished clock step, oldest first. */
export const logEntrySchema = z.object({
  step: z.int().min(0),
  positions: z.array(loggedPositionSchema).default([]),
  rolls: z.array(rollRecordSchema).default([]),
})

/** The party token's id. A grid has at most one. */
export const PARTY_TOKEN_ID = 'party'

export const tokenKindSchema = z.enum(['party', 'monster', 'custom'])

/**
 * A square a tracked token left behind, stamped with the clock step it left.
 * Steps can be below 0 for a trail laid by hand from before the session.
 */
export const trailStepSchema = z.object({ square: squareKeySchema, step: z.int() })

/** One move of a token, made at a clock step. */
export const moveSchema = z.object({ from: squareKeySchema, to: squareKeySchema, step: z.int() })

/**
 * A marker on the grid. Monster tokens take their name, letters and color from their library
 * type, so a change there shows here. Party and one-off tokens keep their own.
 */
export const tokenSchema = z.object({
  id: z.string().min(1),
  kind: tokenKindSchema,
  /** Monster tokens: the library type and the copy number, as in W1, W2. */
  typeId: z.string().min(1).optional(),
  number: z.int().min(1).optional(),
  /** One-off tokens. */
  name: z.string().trim().min(1).max(60).optional(),
  letters: z.string().trim().min(1).max(3).optional(),
  color: colorSchema.optional(),
  square: squareKeySchema,
  /** Every move, oldest first. */
  history: z.array(moveSchema).default([]),
  /** Squares left behind, oldest first. Only for types that leave a trail, or laid by hand. */
  trail: z.array(trailStepSchema).default([]),
  /** Where the token moves when the clock next moves on, shown faintly on the grid. */
  plannedMove: squareKeySchema.optional(),
})

/**
 * The starting setup: where every token was, with its trail and history, and the clock step,
 * when "Save as starting setup" was used. "Reset to start" puts them back.
 */
export const startSetupSchema = z.object({
  tokens: z.array(tokenSchema).default([]),
  clockStep: z.int().min(0).default(0),
  savedAt: z.iso.datetime(),
})

/** The fields of a one-off token, such as a named NPC. */
export const customTokenSchema = z.object({
  name: z.string().trim().min(1, 'Give the token a name').max(60),
  letters: z.string().trim().min(1, 'Give it 1 to 3 letters').max(3, 'At most 3 letters'),
  color: colorSchema,
})

export const gridNameSchema = z.string().trim().min(1, 'Give the grid a name').max(80)

/** The fields chosen when making a new grid. */
export const newGridSchema = z.object({
  name: gridNameSchema,
  label: z.string().trim().max(80).default(''),
  columns: z.int().min(1).max(MAX_COLUMNS, `At most ${MAX_COLUMNS} columns`),
  rows: z.int().min(1).max(MAX_ROWS, `At most ${MAX_ROWS} rows`),
  defaultBiomeId: z.string().min(1, 'Pick a biome'),
})

export const gridSchema = newGridSchema.extend({
  version: z.literal(GRID_FILE_VERSION),
  id: gridIdSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  squares: z.record(squareKeySchema, squareSchema).default({}),
  rolls: z.array(rollRecordSchema).max(ROLL_HISTORY_LIMIT).default([]),
  clock: clockSchema.prefault({}),
  tokens: z.array(tokenSchema).default([]),
  timedEvents: z.array(timedEventSchema).default([]),
  log: z.array(logEntrySchema).default([]),
  tracking: trackingSettingsSchema.prefault({}),
  lines: z.array(lineSchema).default([]),
  start: startSetupSchema.optional(),
  /** Encounter tables only this grid uses, next to the shared library's. */
  encounterTables: z.array(encounterTableSchema).default([]),
})

/** What the grid list shows. */
export const gridSummarySchema = gridSchema.pick({
  id: true,
  name: true,
  label: true,
  columns: true,
  rows: true,
  updatedAt: true,
})

export const copyGridSchema = z.object({ name: gridNameSchema })

export type NewGrid = z.infer<typeof newGridSchema>
export type Grid = z.infer<typeof gridSchema>
export type GridSummary = z.infer<typeof gridSummarySchema>
export type Square = z.infer<typeof squareSchema>
export type EncounterWhen = z.infer<typeof encounterWhenSchema>
export type Marker = z.infer<typeof markerSchema>
export type RollRecord = z.infer<typeof rollRecordSchema>
export type Clock = z.infer<typeof clockSchema>
export type Token = z.infer<typeof tokenSchema>
export type StartSetup = z.infer<typeof startSetupSchema>
export type TimedEvent = z.infer<typeof timedEventSchema>
export type TimedEventTarget = z.infer<typeof timedEventTargetSchema>
export type LogEntry = z.infer<typeof logEntrySchema>
export type LoggedPosition = z.infer<typeof loggedPositionSchema>
export type CustomToken = z.infer<typeof customTokenSchema>
export type TokenKind = z.infer<typeof tokenKindSchema>
export type TrailStep = z.infer<typeof trailStepSchema>
export type Move = z.infer<typeof moveSchema>
export type Direction = z.infer<typeof directionSchema>
export type DirectionText = z.infer<typeof directionTextSchema>
export type TierText = z.infer<typeof tierTextSchema>
export type Point = z.infer<typeof pointSchema>
export type Line = z.infer<typeof lineSchema>
export type TrackingSettings = z.infer<typeof trackingSettingsSchema>

/** A grid file that could not be read, shown on the grid list so it is never silently lost. */
export interface GridFileProblem {
  file: string
  message: string
}

export interface GridList {
  grids: GridSummary[]
  problems: GridFileProblem[]
}
