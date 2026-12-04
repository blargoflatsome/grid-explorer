import { defineStore } from 'pinia'
import { LIBRARY_FILE_VERSION, type LibraryFile, type LibraryKind } from '#shared/schemas/library'

type Items<K extends LibraryKind> = LibraryFile<K>['items']

/** The shared library, loaded once per file and used by every page. */
export const useLibraryStore = defineStore('library', () => {
  const biomes = ref<Items<'biomes'>>([])
  const encounters = ref<Items<'encounters'>>([])
  const encounterTables = ref<Items<'encounter-tables'>>([])
  const monsters = ref<Items<'monsters'>>([])
  const lineStyles = ref<Items<'line-styles'>>([])
  const loaded = new Set<LibraryKind>()

  const lists: { [K in LibraryKind]: Ref<Items<K>> } = {
    biomes,
    encounters,
    'encounter-tables': encounterTables,
    monsters,
    'line-styles': lineStyles,
  }

  const biomeById = computed(() => new Map(biomes.value.map((b) => [b.id, b])))
  const encounterById = computed(() => new Map(encounters.value.map((e) => [e.id, e])))
  const encounterTableById = computed(() => new Map(encounterTables.value.map((t) => [t.id, t])))
  const monsterById = computed(() => new Map(monsters.value.map((m) => [m.id, m])))
  const lineStyleById = computed(() => new Map(lineStyles.value.map((s) => [s.id, s])))

  async function load<K extends LibraryKind>(kind: K): Promise<void> {
    if (loaded.has(kind)) return
    const file = await $fetch<LibraryFile<K>>(`/api/library/${kind}`)
    lists[kind].value = file.items
    loaded.add(kind)
  }

  /** The items of one kind. */
  const itemsOf = <K extends LibraryKind>(kind: K): Items<K> => lists[kind].value

  const loadBiomes = () => load('biomes')
  const loadEncounters = () => Promise.all([load('encounters'), load('encounter-tables')])
  const loadMonsters = () => load('monsters')
  const loadLineStyles = () => load('line-styles')
  const loadAll = () =>
    Promise.all([loadBiomes(), loadEncounters(), loadMonsters(), loadLineStyles()])

  /** Saves a whole library file. The server checks it and refuses removing a biome in use. */
  async function save<K extends LibraryKind>(kind: K, items: Items<K>): Promise<void> {
    const file = await $fetch<LibraryFile<K>>(`/api/library/${kind}`, {
      method: 'PUT',
      body: { version: LIBRARY_FILE_VERSION, items },
    })
    lists[kind].value = file.items
    loaded.add(kind)
  }

  return {
    biomes,
    encounters,
    encounterTables,
    monsters,
    lineStyles,
    biomeById,
    encounterById,
    encounterTableById,
    monsterById,
    lineStyleById,
    loadBiomes,
    loadEncounters,
    loadMonsters,
    loadLineStyles,
    loadAll,
    itemsOf,
    save,
  }
})
