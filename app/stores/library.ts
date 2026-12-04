import { defineStore } from 'pinia'
import type { LibraryFile, LibraryKind } from '#shared/schemas/library'

type Items<K extends LibraryKind> = LibraryFile<K>['items']

/** The shared library, loaded once per file and used by every page. */
export const useLibraryStore = defineStore('library', () => {
  const biomes = ref<Items<'biomes'>>([])
  const encounters = ref<Items<'encounters'>>([])
  const encounterTables = ref<Items<'encounter-tables'>>([])
  const loaded = new Set<LibraryKind>()

  const biomeById = computed(() => new Map(biomes.value.map((b) => [b.id, b])))
  const encounterById = computed(() => new Map(encounters.value.map((e) => [e.id, e])))
  const encounterTableById = computed(() => new Map(encounterTables.value.map((t) => [t.id, t])))

  async function load<K extends LibraryKind>(kind: K, target: Ref<Items<K>>): Promise<void> {
    if (loaded.has(kind)) return
    const file = await $fetch<LibraryFile<K>>(`/api/library/${kind}`)
    target.value = file.items
    loaded.add(kind)
  }

  const loadBiomes = () => load('biomes', biomes)
  const loadEncounters = () =>
    Promise.all([load('encounters', encounters), load('encounter-tables', encounterTables)])

  return {
    biomes,
    encounters,
    encounterTables,
    biomeById,
    encounterById,
    encounterTableById,
    loadBiomes,
    loadEncounters,
  }
})
