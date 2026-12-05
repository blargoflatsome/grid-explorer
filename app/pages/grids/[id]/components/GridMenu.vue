<template>
  <div>
    <UDropdownMenu :items="items" :content="{ align: 'end' }" :ui="{ content: 'w-64' }">
      <UButton
        icon="i-lucide-settings-2"
        trailing-icon="i-lucide-chevron-down"
        color="neutral"
        variant="outline"
      >
        Grid
      </UButton>
    </UDropdownMenu>

    <TrackingSettings v-model:open="trackingOpen" :settings="grid.tracking" />
    <ResizeControls
      v-model:open="resizeOpen"
      :grid="grid"
      @resized="(...args) => emit('resized', ...args)"
    />
    <GridTables v-model:open="tablesOpen" />

    <UModal
      v-model:open="resetOpen"
      title="Reset to the starting setup?"
      description="Tokens, their trails and the clock go back to where they were when the starting setup was saved. Squares, drawings and notes stay as they are. Undo can bring the session back."
    >
      <template #body>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="resetOpen = false">Cancel</UButton>
          <UButton color="warning" @click="reset">Reset to start</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { Grid } from '#shared/schemas/grid'
import type { GridEdge, GridSize } from '#shared/utils/resize'
import GridTables from './GridTables.vue'
import ResizeControls from './ResizeControls.vue'
import TrackingSettings from './TrackingSettings.vue'

/** The grid's settings, its starting setup and which lines show, in one menu. */
const props = defineProps<{ grid: Grid; mode: 'edit' | 'run' }>()
/** Line styles whose lines are hidden. Not saved: it only changes the view. */
const hiddenStyles = defineModel<string[]>('hiddenStyles', { required: true })
const emit = defineEmits<{
  resized: [edge: GridEdge, count: number, before: GridSize]
  reset: []
}>()

const gridStore = useGridStore()
const library = useLibraryStore()
const toast = useToast()

const trackingOpen = ref(false)
const resizeOpen = ref(false)
const tablesOpen = ref(false)
const resetOpen = ref(false)

const lineCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const line of props.grid.lines) {
    counts.set(line.styleId, (counts.get(line.styleId) ?? 0) + 1)
  }
  return counts
})

const layerItems = computed<DropdownMenuItem[]>(() =>
  library.lineStyles.length
    ? library.lineStyles.map((style) => ({
        type: 'checkbox' as const,
        label: `${style.name} (${lineCounts.value.get(style.id) ?? 0})`,
        checked: !hiddenStyles.value.includes(style.id),
        onUpdateChecked: (shown: boolean) => {
          hiddenStyles.value = shown
            ? hiddenStyles.value.filter((id) => id !== style.id)
            : [...hiddenStyles.value, style.id]
        },
        // Keep the menu open to change several at once.
        onSelect: (event: Event) => event.preventDefault(),
      }))
    : [{ label: 'No line styles', disabled: true }],
)

const items = computed<DropdownMenuItem[][]>(() => {
  const hidden = hiddenStyles.value.length
  const view: DropdownMenuItem[] = [
    {
      label: hidden ? `Show lines (${hidden} hidden)` : 'Show lines',
      icon: 'i-lucide-layers',
      children: layerItems.value,
    },
  ]
  const start: DropdownMenuItem[] = [
    {
      label: 'Reset to start…',
      icon: 'i-lucide-rotate-ccw',
      disabled: !props.grid.start,
      description: props.grid.start
        ? `Saved ${formatDateTime(props.grid.start.savedAt)}`
        : 'No starting setup yet',
      onSelect: () => {
        resetOpen.value = true
      },
    },
  ]
  if (props.mode === 'run') return [start, view]
  return [
    [
      {
        label: `Tracking check (DC ${props.grid.tracking.dc})…`,
        icon: 'i-lucide-footprints',
        onSelect: () => {
          trackingOpen.value = true
        },
      },
      {
        label: `Resize (${props.grid.columns} × ${props.grid.rows})…`,
        icon: 'i-lucide-scaling',
        onSelect: () => {
          resizeOpen.value = true
        },
      },
      {
        label: 'Encounter tables…',
        icon: 'i-lucide-dices',
        onSelect: () => {
          tablesOpen.value = true
        },
      },
    ],
    [
      {
        label: 'Save as starting setup',
        icon: 'i-lucide-flag',
        description: 'Remembers every token, its trail and the clock.',
        onSelect: saveStart,
      },
      ...start,
    ],
    view,
  ]
})

function saveStart(): void {
  gridStore.saveStartingSetup()
  toast.add({ title: 'Starting setup saved', icon: 'i-lucide-flag', color: 'success' })
}

function reset(): void {
  resetOpen.value = false
  if (gridStore.resetToStart()) {
    toast.add({ title: 'Back at the starting setup', icon: 'i-lucide-rotate-ccw' })
    emit('reset')
  }
}
</script>
