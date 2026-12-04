import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { libraryFileSchemas, libraryKinds } from '#shared/schemas/library'

// The starter set is copied into every new data folder, so it must always be valid.
describe('starter library', () => {
  it.each(libraryKinds)('%s.json matches its schema', (kind) => {
    const raw = JSON.parse(
      readFileSync(new URL(`../starter/library/${kind}.json`, import.meta.url), 'utf8'),
    )
    const result = libraryFileSchemas[kind].safeParse(raw)
    expect(result.error?.issues ?? []).toEqual([])
  })

  it('only points to encounters and monsters that exist', () => {
    const read = (kind: string) =>
      JSON.parse(readFileSync(new URL(`../starter/library/${kind}.json`, import.meta.url), 'utf8'))
    const encounters = libraryFileSchemas.encounters.parse(read('encounters')).items
    const tables = libraryFileSchemas['encounter-tables'].parse(read('encounter-tables')).items
    const monsters = libraryFileSchemas.monsters.parse(read('monsters')).items

    const encounterIds = new Set(encounters.map((e) => e.id))
    const tableIds = new Set(tables.map((t) => t.id))
    const monsterIds = new Set(monsters.map((m) => m.id))

    for (const encounter of encounters) {
      if (encounter.monsterTypeId) expect(monsterIds).toContain(encounter.monsterTypeId)
    }
    for (const entry of tables.flatMap((t) => t.entries)) {
      if (entry.encounterId) expect(encounterIds).toContain(entry.encounterId)
      if (entry.tableId) expect(tableIds).toContain(entry.tableId)
    }
  })
})
