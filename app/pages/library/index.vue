<template>
  <div>
    <AppHeader />
    <UContainer class="py-8">
      <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-highlighted text-3xl font-semibold">Library</h1>
          <p class="text-muted mt-1">
            The reusable pieces every grid draws from. A change here shows in every grid that uses
            it.
          </p>
        </div>
        <ImportButton @load="startImport" @error="showImportError">Import</ImportButton>
      </header>

      <UAlert
        v-if="loadError"
        color="error"
        variant="subtle"
        title="The library could not be loaded"
        :description="loadError"
      />

      <template v-else>
        <UTabs v-model="tab" :items="TABS" :content="false" class="mb-6" />

        <ItemEditor
          v-if="tab === 'biomes'"
          :key="tab"
          :items="library.biomes"
          :schema="biomeSchema"
          title="Biomes"
          noun="biome"
          plural="biomes"
          :name-of="(b) => b.name"
          :color-of="(b) => b.color"
          :blank="blankBiome"
          :save="(items) => library.save('biomes', items)"
          :export-items="(items) => exportLibrary('biomes', items)"
          :delete-blocked="biomeInUse"
          delete-warning="The biome is removed from the library. Undo can’t bring it back."
        >
          <template #fields="{ editor }">
            <BiomeFields v-model="editor.draft" />
          </template>
        </ItemEditor>

        <ItemEditor
          v-else-if="tab === 'encounters'"
          :key="tab"
          :items="library.encounters"
          :schema="encounterSchema"
          title="Encounters"
          noun="encounter"
          plural="encounters"
          :name-of="(e) => e.title"
          :blank="() => ({ title: '', description: '', links: [] })"
          :save="(items) => library.save('encounters', items)"
          :export-items="(items) => exportLibrary('encounters', items)"
        >
          <template #fields="{ editor }">
            <EncounterFields v-model="editor.draft" />
          </template>
        </ItemEditor>

        <ItemEditor
          v-else-if="tab === 'encounter-tables'"
          :key="tab"
          :items="library.encounterTables"
          :schema="encounterTableSchema"
          title="Encounter tables"
          noun="table"
          plural="tables"
          :name-of="(t) => t.name"
          :blank="() => ({ name: '', die: 'd6' as const, entries: [], links: [] })"
          :save="(items) => library.save('encounter-tables', items)"
          :export-items="(items) => exportLibrary('encounter-tables', items)"
        >
          <template #fields="{ editor }">
            <EncounterTableFields
              v-model="editor.draft"
              :encounters="encounterItems"
              :tables="tableItems"
            />
          </template>
        </ItemEditor>

        <ItemEditor
          v-else-if="tab === 'monsters'"
          :key="tab"
          :items="library.monsters"
          :schema="monsterTypeSchema"
          title="Monster types"
          noun="monster type"
          plural="monster types"
          :name-of="(m) => m.name"
          :color-of="(m) => m.color"
          :blank="blankMonster"
          :save="(items) => library.save('monsters', items)"
          :export-items="(items) => exportLibrary('monsters', items)"
        >
          <template #fields="{ editor }">
            <MonsterFields v-model="editor.draft" />
          </template>
        </ItemEditor>

        <ItemEditor
          v-else
          :key="tab"
          :items="library.lineStyles"
          :schema="lineStyleSchema"
          title="Line styles"
          noun="line style"
          plural="line styles"
          :name-of="(s) => s.name"
          :color-of="(s) => s.color"
          :blank="() => ({ name: '', color: '#8b5a2b', width: 3, pattern: 'solid' as const })"
          :save="(items) => library.save('line-styles', items)"
          :export-items="(items) => exportLibrary('line-styles', items)"
        >
          <template #fields="{ editor }">
            <LineStyleFields v-model="editor.draft" />
          </template>
        </ItemEditor>
      </template>

      <UModal
        :open="Boolean(importing)"
        title="Some items are already in your library"
        :description="importing ? clashText(importing) : ''"
        @update:open="(open) => !open && (importing = undefined)"
      >
        <template #body>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="importing = undefined">Cancel</UButton>
            <UButton color="neutral" variant="outline" @click="finishImport('keepBoth')">
              Keep both
            </UButton>
            <UButton color="warning" @click="finishImport('replace')">Replace</UButton>
          </div>
        </template>
      </UModal>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import {
  biomeSchema,
  encounterSchema,
  encounterTableSchema,
  isLibraryKind,
  lineStyleSchema,
  monsterTypeSchema,
  type Biome,
  type LibraryExport,
  type LibraryFile,
  type LibraryKind,
  type MonsterType,
} from '#shared/schemas/library'
import {
  clashingIds,
  exportFileName,
  libraryExport,
  mergeImported,
  parseLibraryExport,
} from '#shared/utils/exchange'
import BiomeFields from './components/BiomeFields.vue'
import EncounterFields from './components/EncounterFields.vue'
import LineStyleFields from './components/LineStyleFields.vue'
import MonsterFields from './components/MonsterFields.vue'

const route = useRoute()
const router = useRouter()
const library = useLibraryStore()
const loadError = ref('')

const TABS: { label: string; value: LibraryKind; icon: string }[] = [
  { label: 'Biomes', value: 'biomes', icon: 'i-lucide-trees' },
  { label: 'Encounters', value: 'encounters', icon: 'i-lucide-swords' },
  { label: 'Encounter tables', value: 'encounter-tables', icon: 'i-lucide-dices' },
  { label: 'Monster types', value: 'monsters', icon: 'i-lucide-paw-print' },
  { label: 'Line styles', value: 'line-styles', icon: 'i-lucide-spline' },
]

// The open tab is kept in the address.
const tab = computed({
  get: (): LibraryKind => (isLibraryKind(route.query.tab) ? route.query.tab : 'biomes'),
  set: (value: string | number) => void router.replace({ query: { tab: String(value) } }),
})

/** The grids that use each biome, so a biome in use can't be deleted. */
const biomeUsage = ref<Record<string, string[]>>({})

async function loadUsage(): Promise<void> {
  biomeUsage.value = (
    await $fetch<{ biomes: Record<string, string[]> }>('/api/library/usage')
  ).biomes
}

try {
  await Promise.all([library.loadAll(), loadUsage()])
} catch (error) {
  loadError.value = errorMessage(error)
}

function biomeInUse(biome: Biome): string | undefined {
  const grids = biomeUsage.value[biome.id]
  return grids?.length
    ? `Used by ${grids.join(', ')}. Change those squares to another biome before deleting it.`
    : undefined
}

const blankBiome = (): Omit<Biome, 'id'> => ({
  name: '',
  color: '#7a8f5a',
  description: '',
  canFillGrid: true,
  links: [],
})

const blankClues = () => ({ success: '', nearMiss: '' })
const blankMonster = (): Omit<MonsterType, 'id'> => ({
  name: '',
  letters: '',
  color: '#6b6b6b',
  leavesTrail: true,
  nearDistance: 1,
  clues: {
    onSquare: blankClues(),
    onTrail: blankClues(),
    nearby: blankClues(),
    nowhere: blankClues(),
  },
  links: [],
})

const encounterItems = computed(() =>
  library.encounters.map((e) => ({ label: e.title, value: e.id })),
)
const tableItems = computed(() =>
  library.encounterTables.map((t) => ({ label: t.name, value: t.id })),
)

// Export and import: items of one kind as a JSON file, for backups and other laptops.

const toast = useToast()

/** An item's name: encounters have a title, everything else a name. */
const itemName = (item: { name: string } | { title: string }) =>
  'title' in item ? item.title : item.name

function exportLibrary<K extends LibraryKind>(kind: K, items: LibraryFile<K>['items']): void {
  const only = items.length === 1 ? items[0] : undefined
  downloadJson(exportFileName(only ? itemName(only) : kind), libraryExport(kind, items))
}

/** An imported file waiting for a choice, because some of its ids are already in the library. */
const importing = ref<LibraryExport>()

function clashText(file: LibraryExport): string {
  const clashes = clashingIds(library.itemsOf(file.kind), file.items).length
  const total = file.items.length
  const which =
    clashes === total
      ? `The ${total === 1 ? KIND_NAMES[file.kind][0] : countKind(file.kind, total)} in the file`
      : `${clashes} of the ${countKind(file.kind, total)} in the file`
  return `${which} ${clashes === 1 ? 'is' : 'are'} already in your library. Replace ${clashes === 1 ? 'it' : 'them'} with the imported ${clashes === 1 ? 'one' : 'ones'}, or keep both?`
}

function startImport(data: unknown): void {
  const read = parseLibraryExport(data)
  if (!read.ok) return showImportError(read.error)
  if (clashingIds(library.itemsOf(read.file.kind), read.file.items).length) {
    importing.value = read.file
  } else {
    void saveImport(read.file, 'replace')
  }
}

function finishImport(mode: 'replace' | 'keepBoth'): void {
  const file = importing.value
  importing.value = undefined
  if (file) void saveImport(file, mode)
}

async function saveImport(file: LibraryExport, mode: 'replace' | 'keepBoth'): Promise<void> {
  try {
    const items = mergeImported<{ id: string } & ({ name: string } | { title: string })>(
      library.itemsOf(file.kind),
      file.items,
      mode,
      itemName,
    )
    await library.save(file.kind, items as LibraryFile<typeof file.kind>['items'])
    tab.value = file.kind
    toast.add({
      title: `Imported ${countKind(file.kind, file.items.length)}`,
      color: 'success',
      icon: 'i-lucide-upload',
    })
  } catch (error) {
    showImportError(errorMessage(error))
  }
}

function showImportError(message: string): void {
  toast.add({ title: 'The file could not be imported', description: message, color: 'error' })
}

useHead({ title: 'Library · Grid Explorer' })
</script>
