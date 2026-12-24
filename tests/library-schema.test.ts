import { describe, expect, it } from 'vitest'
import {
  LIBRARY_FILE_VERSION,
  libraryFileSchemas,
  upgradeLibraryFile,
} from '#shared/schemas/library'
import { MONSTER_ICON_IDS, MONSTER_ICONS, monsterIcon } from '#shared/utils/monster-icons'

const wolf = {
  id: 'wolf',
  name: 'Wolf',
  letters: 'W',
  color: '#555555',
  clues: {
    onSquare: { success: '', nearMiss: '' },
    onTrail: { success: '', nearMiss: '' },
    nearby: { success: '', nearMiss: '' },
    nowhere: { success: '', nearMiss: '' },
  },
}

describe('upgradeLibraryFile', () => {
  it('drops the copy limit from version 1 monster types', () => {
    const file = libraryFileSchemas.monsters.parse(
      upgradeLibraryFile({ version: 1, items: [{ ...wolf, maxCount: 4 }] }),
    )
    expect(file.version).toBe(LIBRARY_FILE_VERSION)
    expect(file.items[0]).not.toHaveProperty('maxCount')
  })

  it('leaves files of an unknown version for the check to refuse', () => {
    const upgraded = upgradeLibraryFile({ version: 99, items: [] })
    expect(libraryFileSchemas.monsters.safeParse(upgraded).success).toBe(false)
    expect(upgradeLibraryFile(null)).toBeNull()
  })

  it('takes a monster icon from the set and refuses others', () => {
    const file = (icon: string) => ({ version: LIBRARY_FILE_VERSION, items: [{ ...wolf, icon }] })
    expect(libraryFileSchemas.monsters.safeParse(file('spider')).success).toBe(true)
    expect(libraryFileSchemas.monsters.safeParse(file('dragon')).success).toBe(false)
  })
})

describe('monster icons', () => {
  it('has ten distinct icons, each with a label and paths', () => {
    expect(MONSTER_ICONS).toHaveLength(10)
    expect(new Set(MONSTER_ICONS.map((i) => i.id))).toEqual(new Set(MONSTER_ICON_IDS))
    for (const icon of MONSTER_ICONS) {
      expect(icon.label).not.toBe('')
      expect(icon.paths.length).toBeGreaterThan(0)
    }
  })

  it('finds an icon by id', () => {
    expect(monsterIcon('bat')?.label).toBe('Bat')
    expect(monsterIcon(undefined)).toBeUndefined()
    expect(monsterIcon('dragon')).toBeUndefined()
  })
})
