<template>
  <UModal
    v-model:open="open"
    title="This grid’s encounter tables"
    description="Tables only this grid uses. They show next to the library’s tables on its squares."
    :ui="{ content: 'sm:max-w-5xl' }"
  >
    <UButton icon="i-lucide-dices" color="neutral" variant="outline">Grid tables</UButton>
    <template #body>
      <ItemEditor
        :items="gridStore.grid?.encounterTables ?? []"
        :schema="encounterTableSchema"
        title="Tables"
        noun="table"
        plural="tables of its own"
        :name-of="(t) => t.name"
        :blank="() => ({ name: '', die: 'd6' as const, entries: [], links: [] })"
        :save="gridStore.setGridTables"
        :export-items="exportTables"
        :taken-ids="library.encounterTables.map((t) => t.id)"
        id-prefix="grid-"
        delete-warning="Squares that use it lose it. Undo brings it back."
        :level="3"
      >
        <template #fields="{ editor }">
          <EncounterTableFields
            v-model="editor.draft"
            :encounters="encounterItems"
            :tables="tableItems"
          />
        </template>
      </ItemEditor>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { encounterTableSchema, type EncounterTable } from '#shared/schemas/library'
import { exportFileName, libraryExport } from '#shared/utils/exchange'
import { useEncounterTables } from '../composables/useEncounterTables'

/** Edits the encounter tables only this grid uses. */
const gridStore = useGridStore()
const library = useLibraryStore()
const { tableChoices } = useEncounterTables()
const open = ref(false)

const tableItems = computed(() =>
  tableChoices.value.map((t) => ({
    label: t.own ? `${t.name} (this grid)` : t.name,
    value: t.value,
  })),
)
/** Exported tables import into the library like any library table. */
function exportTables(tables: EncounterTable[]): void {
  const name = tables.length === 1 ? tables[0]!.name : `${gridStore.grid?.name ?? 'grid'} tables`
  downloadJson(exportFileName(name), libraryExport('encounter-tables', tables))
}

const encounterItems = computed(() =>
  library.encounters.map((e) => ({ label: e.title, value: e.id })),
)
</script>
