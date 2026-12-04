import { z } from 'zod'
import { MAX_COLUMNS, MAX_ROWS } from '../utils/squares'
import { linkSchema } from './library'

// One grid file: grids/<id>.json in the data folder.
// Bump the version and add an upgrade step when the format changes.
export const GRID_FILE_VERSION = 1

/** Lower-case letters, digits and single dashes. Also the file name. */
export const gridIdSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Not a valid grid id')

/** Chessboard label such as A1 or Z40. */
export const squareKeySchema = z.string().regex(/^[A-Z][1-9]\d?$/, 'Not a square label')

/** When the app reminds you of an encounter or table on a square. It never rolls for you. */
export const encounterWhenSchema = z.enum(['always', 'entering', 'clockStep'])

/** Symbols that can be shown on a square. Labels and symbols are in shared/utils/markers.ts. */
export const markerSchema = z.enum(['encounter', 'interest', 'danger', 'blocked'])

export const directionSchema = z.enum(['north', 'east', 'south', 'west'])

/** What the party learns exploring one direction, by check result. Blank tiers are left out. */
export const directionTextSchema = z.object({
  success: z.string().optional(),
  nearMiss: z.string().optional(),
  failure: z.string().optional(),
})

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
export type Direction = z.infer<typeof directionSchema>
export type DirectionText = z.infer<typeof directionTextSchema>

/** A grid file that could not be read, shown on the grid list so it is never silently lost. */
export interface GridFileProblem {
  file: string
  message: string
}

export interface GridList {
  grids: GridSummary[]
  problems: GridFileProblem[]
}
