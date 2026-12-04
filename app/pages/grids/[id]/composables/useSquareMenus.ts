import { MARKERS } from '#shared/utils/markers'
import { useEncounterTables } from './useEncounterTables'

/** Menu items for the biome, marker and encounter table pickers on a square. */
export function useSquareMenus() {
  const library = useLibraryStore()
  const { tableChoices } = useEncounterTables()

  const biomeItems = computed(() => library.biomes.map((b) => ({ label: b.name, value: b.id })))

  const markerItems = [
    { label: 'None', value: NONE },
    ...Object.entries(MARKERS).map(([value, m]) => ({ label: `${m.symbol}  ${m.label}`, value })),
  ]

  const tableItems = computed(() => [
    { label: 'None', value: NONE },
    ...tableChoices.value.map((t) => ({
      label: `${t.name} (${t.own ? 'this grid, ' : ''}${dieName(t.die)})`,
      value: t.value,
    })),
  ])

  return { biomeItems, markerItems, tableItems }
}
