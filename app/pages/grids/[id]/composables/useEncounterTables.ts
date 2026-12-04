import { mergeTables } from '#shared/utils/library'

/** The open grid's own encounter tables together with the library's, by id. */
export function useEncounterTables() {
  const gridStore = useGridStore()
  const library = useLibraryStore()

  const tableById = computed(() =>
    mergeTables(gridStore.grid?.encounterTables ?? [], library.encounterTables),
  )

  /** Every table by name, the grid's own first, then the library's. */
  const tableChoices = computed(() => {
    const own = gridStore.grid?.encounterTables ?? []
    const ownIds = new Set(own.map((t) => t.id))
    return [
      ...own.map((t) => ({ name: t.name, value: t.id, die: t.die, own: true })),
      ...library.encounterTables
        .filter((t) => !ownIds.has(t.id))
        .map((t) => ({ name: t.name, value: t.id, die: t.die, own: false })),
    ]
  })

  return { tableById, tableChoices }
}
