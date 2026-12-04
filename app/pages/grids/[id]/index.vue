<template>
  <UContainer class="py-6">
    <ULink to="/" class="text-muted hover:text-default mb-4 inline-flex items-center gap-1">
      <UIcon name="i-lucide-arrow-left" aria-hidden="true" />
      All grids
    </ULink>

    <UAlert
      v-if="loadError"
      color="error"
      variant="subtle"
      title="This grid could not be opened"
      :description="loadError"
    />

    <template v-else-if="grid">
      <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-3xl font-semibold">{{ grid.name }}</h1>
          <p class="text-muted mt-1">
            {{ grid.columns }} × {{ grid.rows }} squares<span v-if="grid.label">
              · {{ grid.label }}</span
            >
          </p>
        </div>
        <p class="text-muted flex items-center gap-1 text-sm" role="status">
          <UIcon :name="saveStatus.icon" aria-hidden="true" />
          {{ saveStatus.text }}
        </p>
      </header>

      <UAlert
        v-if="gridStore.saveState === 'error'"
        color="error"
        variant="subtle"
        title="Your last change was not saved"
        :description="gridStore.saveError"
        :actions="[{ label: 'Try again', onClick: () => gridStore.save() }]"
        class="mb-6"
      />

      <div class="flex items-start gap-6">
        <GridMap
          ref="map"
          v-model:selected="selected"
          :grid="grid"
          :biome-by-id="library.biomeById"
          class="min-w-0 flex-1"
        />

        <aside
          aria-label="Square details"
          class="border-default sticky top-4 max-h-[calc(100dvh-2rem)] w-96 shrink-0 overflow-y-auto rounded-lg border p-4"
        >
          <SquarePanel v-if="selected" :key="selected" :label="selected" @close="closePanel" />
          <p v-else class="text-muted">
            Pick a square to see and edit what's there. Run mode and editing many squares at once
            come next.
          </p>
        </aside>
      </div>
    </template>
  </UContainer>
</template>

<script setup lang="ts">
import GridMap from './components/GridMap.vue'
import SquarePanel from './components/SquarePanel.vue'

const route = useRoute()
const gridStore = useGridStore()
const library = useLibraryStore()

const grid = computed(() => gridStore.grid)
const loadError = ref('')
const selected = ref<string>()
const map = useTemplateRef('map')

try {
  await Promise.all([
    gridStore.load(String(route.params.id)),
    library.loadBiomes(),
    library.loadEncounters(),
  ])
} catch (error) {
  loadError.value = errorMessage(error)
}

function closePanel(): void {
  const label = selected.value
  selected.value = undefined
  if (label) nextTick(() => map.value?.focusSquare(label))
}

const saveStatus = computed(() => {
  switch (gridStore.saveState) {
    case 'saving':
    case 'waiting':
      return { icon: 'i-lucide-loader', text: 'Saving…' }
    case 'error':
      return { icon: 'i-lucide-circle-alert', text: 'Not saved' }
    default:
      return { icon: 'i-lucide-check', text: 'All changes saved' }
  }
})

// Save before leaving, and warn if the browser tab is closed with a save still waiting.
onBeforeRouteLeave(() => gridStore.flush())
function warnIfUnsaved(event: BeforeUnloadEvent): void {
  if (gridStore.hasUnsavedChanges) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', warnIfUnsaved))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnIfUnsaved))

useHead({ title: () => (grid.value ? `${grid.value.name} · Grid Explorer` : 'Grid Explorer') })
</script>
