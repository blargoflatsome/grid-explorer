import { describe, expect, it } from 'vitest'
import { GRID_FILE_VERSION, gridSchema } from '#shared/schemas/grid'
import { LIBRARY_FILE_VERSION } from '#shared/schemas/library'
import {
  clashingIds,
  exportFileName,
  libraryExport,
  libraryRefs,
  mergeImported,
  missingLibraryRefs,
  parseLibraryExport,
} from '#shared/utils/exchange'

const now = '2026-12-03T10:00:00.000Z'
const grid = gridSchema.parse({
  name: 'Marsh',
  columns: 4,
  rows: 4,
  defaultBiomeId: 'swamp',
  version: GRID_FILE_VERSION,
  id: 'marsh',
  createdAt: now,
  updatedAt: now,
  squares: {
    A1: {
      biomeId: 'river',
      encounters: [{ encounterId: 'storm' }],
      encounterTable: { tableId: 'wild' },
    },
    B1: { encounterTable: { tableId: 'grid-bog' } },
  },
  encounterTables: [
    {
      id: 'grid-bog',
      name: 'Bog',
      die: 'd4',
      entries: [
        { range: { min: 1, max: 2 }, encounterId: 'leeches' },
        { range: { min: 3, max: 4 }, tableId: 'wild' },
      ],
    },
  ],
  tokens: [{ id: 'wolf-1', kind: 'monster', typeId: 'wolf', number: 1, square: 'A1' }],
  lines: [
    {
      id: 'l',
      styleId: 'road',
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ],
    },
  ],
})

const biome = { id: 'swamp', name: 'Swamp', color: '#445533' }

describe('exportFileName', () => {
  it('makes a file-safe name', () => {
    expect(exportFileName('Dark Forest')).toBe('dark-forest.json')
    expect(exportFileName('???')).toBe('export.json')
  })
})

describe('libraryExport and parseLibraryExport', () => {
  it('round-trips items with their kind', () => {
    const file = libraryExport('biomes', [
      { ...biome, description: '', canFillGrid: true, links: [] },
    ])
    expect(file).toMatchObject({ kind: 'biomes', version: LIBRARY_FILE_VERSION })
    const read = parseLibraryExport(JSON.parse(JSON.stringify(file)))
    expect(read).toEqual({ ok: true, file })
  })

  it('fills in defaults for fields an older file leaves out', () => {
    const read = parseLibraryExport({ kind: 'biomes', version: 1, items: [biome] })
    expect(read.ok && read.file.items[0]).toMatchObject({ canFillGrid: true, links: [] })
  })

  it('says why a file can’t be used', () => {
    expect(parseLibraryExport({ name: 'Marsh' })).toEqual({
      ok: false,
      error: 'This is not a Grid Explorer library file.',
    })
    const bad = parseLibraryExport({ kind: 'biomes', version: 1, items: [{ id: 'x' }] })
    expect(bad.ok).toBe(false)
    expect(!bad.ok && bad.error).toMatch(/^This biomes file does not match/)
  })
})

describe('clashingIds', () => {
  it('lists imported ids already in the list', () => {
    expect(clashingIds([{ id: 'a' }, { id: 'b' }], [{ id: 'b' }, { id: 'c' }])).toEqual(['b'])
  })
})

describe('mergeImported', () => {
  const existing = [
    { id: 'wolf', name: 'Wolf' },
    { id: 'bear', name: 'Bear' },
  ]
  const imported = [
    { id: 'wolf', name: 'Dire wolf' },
    { id: 'boar', name: 'Boar' },
  ]
  const nameOf = (i: { name: string }) => i.name

  it('replaces items with the same id and adds new ones', () => {
    expect(mergeImported(existing, imported, 'replace', nameOf)).toEqual([
      { id: 'wolf', name: 'Dire wolf' },
      { id: 'bear', name: 'Bear' },
      { id: 'boar', name: 'Boar' },
    ])
  })

  it('keeps both under a new id made from the name', () => {
    expect(mergeImported(existing, imported, 'keepBoth', nameOf)).toEqual([
      ...existing,
      { id: 'dire-wolf', name: 'Dire wolf' },
      { id: 'boar', name: 'Boar' },
    ])
  })
})

describe('libraryRefs', () => {
  it('collects what the grid points to, leaving out its own tables', () => {
    const refs = libraryRefs(grid)
    expect([...refs.biomes].sort()).toEqual(['river', 'swamp'])
    expect([...refs.encounters].sort()).toEqual(['leeches', 'storm'])
    expect([...refs['encounter-tables']]).toEqual(['wild'])
    expect([...refs.monsters]).toEqual(['wolf'])
    expect([...refs['line-styles']]).toEqual(['road'])
  })
})

describe('missingLibraryRefs', () => {
  it('names only what the library lacks', () => {
    expect(
      missingLibraryRefs(grid, {
        biomes: [{ id: 'swamp' }],
        encounters: [{ id: 'storm' }, { id: 'leeches' }],
        'encounter-tables': [{ id: 'wild' }],
        monsters: [],
        'line-styles': [{ id: 'road' }],
      }),
    ).toEqual({ biomes: ['river'], monsters: ['wolf'] })
  })
})
