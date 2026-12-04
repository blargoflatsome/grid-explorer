import { MARKERS } from '#shared/utils/markers'
import { NONE } from '../utils/labels'

/** Menu items for the biome, marker and encounter table pickers on a square. */
export function useSquareMenus() {
  const library = useLibraryStore()

  const biomeItems = computed(() => library.biomes.map((b) => ({ label: b.name, value: b.id })))

  const markerItems = [
    { label: 'None', value: NONE },
    ...Object.entries(MARKERS).map(([value, m]) => ({ label: `${m.symbol}  ${m.label}`, value })),
  ]

  const tableItems = computed(() => [
    { label: 'None', value: NONE },
    ...library.encounterTables.map((t) => ({ label: `${t.name} (${t.die})`, value: t.id })),
  ])

  return { biomeItems, markerItems, tableItems }
}
