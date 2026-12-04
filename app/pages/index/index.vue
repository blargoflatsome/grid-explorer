<template>
  <UContainer class="py-10">
    <header class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-3xl font-semibold">Grid Explorer</h1>
        <p class="text-muted mt-1">Build and run travel and hunting grids.</p>
      </div>
      <div class="flex gap-2">
        <ImportButton size="lg" @load="importGrid" @error="showImportError">
          Import grid
        </ImportButton>
        <UButton icon="i-lucide-library" size="lg" color="neutral" variant="outline" to="/library">
          Library
        </UButton>
        <UButton icon="i-lucide-plus" size="lg" @click="newGridOpen = true">New grid</UButton>
      </div>
    </header>

    <section aria-labelledby="grids-heading">
      <h2 id="grids-heading" class="mb-3 text-xl font-semibold">Grids</h2>

      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        title="The grid list could not be loaded"
        :description="errorMessage(error)"
        class="mb-4"
      />

      <UAlert
        v-if="data?.problems.length"
        color="warning"
        variant="subtle"
        title="Some grid files could not be read"
        class="mb-4"
      >
        <template #description>
          <ul class="list-disc ps-5">
            <li v-for="problem in data.problems" :key="problem.file">
              <code>{{ problem.file }}</code>: {{ problem.message }}
            </li>
          </ul>
        </template>
      </UAlert>

      <GridListTable
        v-if="data?.grids.length"
        :grids="data.grids"
        @copy="(grid) => (copying = grid)"
        @rename="(grid) => (renaming = grid)"
        @export="exportGrid"
        @delete="(grid) => (deleting = grid)"
      />

      <UAlert
        v-else-if="data"
        color="neutral"
        variant="subtle"
        title="No grids yet"
        description="Make your first grid with the New grid button."
      />
    </section>

    <NewGridModal v-model:open="newGridOpen" />

    <GridNameModal
      :grid="copying"
      title="Copy grid"
      submit-label="Copy"
      :initial-name="copying ? `${copying.name} (copy)` : ''"
      :save="copyGrid"
      @close="copying = null"
    />

    <GridNameModal
      :grid="renaming"
      title="Rename grid"
      submit-label="Rename"
      :initial-name="renaming?.name ?? ''"
      :save="renameGrid"
      @close="renaming = null"
    />

    <DeleteGridModal :grid="deleting" @deleted="onDeleted" @close="deleting = null" />
  </UContainer>
</template>

<script setup lang="ts">
import type { Grid, GridList, GridSummary } from '#shared/schemas/grid'
import type { LibraryKind } from '#shared/schemas/library'
import { exportFileName } from '#shared/utils/exchange'
import DeleteGridModal from './components/DeleteGridModal.vue'
import GridListTable from './components/GridListTable.vue'
import GridNameModal from './components/GridNameModal.vue'
import NewGridModal from './components/NewGridModal.vue'

const { data, error, refresh } = await useFetch<GridList>('/api/grids')

const newGridOpen = ref(false)
const copying = ref<GridSummary | null>(null)
const renaming = ref<GridSummary | null>(null)
const deleting = ref<GridSummary | null>(null)

async function copyGrid(grid: GridSummary, name: string): Promise<void> {
  await $fetch(`/api/grids/${grid.id}/copy`, { method: 'POST', body: { name } })
  await refresh()
}

async function renameGrid(grid: GridSummary, name: string): Promise<void> {
  const full = await $fetch<Grid>(`/api/grids/${grid.id}`)
  await $fetch(`/api/grids/${grid.id}`, { method: 'PUT', body: { ...full, name } })
  await refresh()
}

const toast = useToast()

async function exportGrid(grid: GridSummary): Promise<void> {
  try {
    downloadJson(exportFileName(grid.name), await $fetch<Grid>(`/api/grids/${grid.id}`))
  } catch (error) {
    toast.add({
      title: 'The grid could not be exported',
      description: errorMessage(error),
      color: 'error',
    })
  }
}

/** Saves an exported grid as a new grid, and warns about library items this laptop lacks. */
async function importGrid(data: unknown): Promise<void> {
  try {
    const result = await $fetch<{
      id: string
      name: string
      missing: Partial<Record<LibraryKind, string[]>>
    }>('/api/grids/import', { method: 'POST', body: data as Record<string, unknown> })
    await refresh()
    const missing = Object.entries(result.missing).map(
      ([kind, ids]) => `${KIND_NAMES[kind as LibraryKind][1]}: ${ids.join(', ')}`,
    )
    toast.add({
      title: `Imported ${result.name}`,
      description: missing.length
        ? `It uses library items this library doesn't have. Import them on the Library screen. Missing ${missing.join('; ')}.`
        : undefined,
      color: missing.length ? 'warning' : 'success',
      duration: missing.length ? 0 : undefined,
      actions: [{ label: 'Open it', to: `/grids/${result.id}` }],
    })
  } catch (error) {
    showImportError(errorMessage(error))
  }
}

function showImportError(message: string): void {
  toast.add({ title: 'The file could not be imported', description: message, color: 'error' })
}

async function onDeleted(): Promise<void> {
  deleting.value = null
  await refresh()
}
</script>
