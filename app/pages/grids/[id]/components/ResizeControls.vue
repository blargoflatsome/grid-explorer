<template>
  <div>
    <UPopover>
      <UButton icon="i-lucide-scaling" color="neutral" variant="outline">Resize</UButton>

      <template #content>
        <section aria-labelledby="resize-heading" class="w-80 space-y-3 p-4">
          <div>
            <h2 id="resize-heading" class="text-lg font-semibold">Resize grid</h2>
            <p class="text-muted text-sm" role="status">
              {{ grid.columns }} columns × {{ grid.rows }} rows
            </p>
          </div>
          <p class="text-muted text-sm">
            Adding at the top or left moves every square's label along. Content stays with its
            square.
          </p>
          <ul class="space-y-2">
            <li
              v-for="edge in edges"
              :key="edge.edge"
              class="flex items-center justify-between gap-2"
            >
              <span>{{ edge.name }}</span>
              <span class="flex gap-1">
                <UButton
                  icon="i-lucide-minus"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  :disabled="!edge.canRemove"
                  :aria-label="`Remove ${edge.line}`"
                  @click="askToRemove(edge.edge)"
                />
                <UButton
                  icon="i-lucide-plus"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  :disabled="!edge.canAdd"
                  :aria-label="`Add a ${edge.unit} at the ${edge.edge}`"
                  @click="resize(edge.edge, 1)"
                />
              </span>
            </li>
          </ul>
          <p class="text-muted text-xs">
            Up to {{ MAX_COLUMNS }} columns and {{ MAX_ROWS }} rows. Undo puts back any change.
          </p>
        </section>
      </template>
    </UPopover>

    <UModal
      v-model:open="confirmOpen"
      :title="pending ? `Remove ${pending.line}?` : 'Remove?'"
      :description="pending?.description"
    >
      <template #body>
        <p class="mb-4 text-sm">
          Squares with content: <strong>{{ pending?.labels.join(', ') }}</strong>
        </p>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="confirmOpen = false">Cancel</UButton>
          <UButton color="error" @click="confirmRemove">Remove {{ pending?.unit }}</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { Grid } from '#shared/schemas/grid'
import { GRID_EDGES, labelsAtEdge, resizedSize, type GridEdge } from '#shared/utils/resize'

const props = defineProps<{ grid: Grid }>()
/** After a resize, with the size before it, so the page can move the selection along. */
const emit = defineEmits<{
  resized: [edge: GridEdge, count: number, before: { columns: number; rows: number }]
}>()

const gridStore = useGridStore()

/** The row or column at an edge, in words: "the top row (row 1)", "the left column (A)". */
function lineName(edge: GridEdge): string {
  const { columns, rows } = props.grid
  switch (edge) {
    case 'top':
      return 'the top row (row 1)'
    case 'bottom':
      return `the bottom row (row ${rows})`
    case 'left':
      return 'the left column (A)'
    case 'right':
      return `the right column (${columnLabel(columns - 1)})`
  }
}

const EDGE_NAMES: Record<GridEdge, string> = {
  top: 'Top',
  bottom: 'Bottom',
  left: 'Left',
  right: 'Right',
}

const edges = computed(() =>
  GRID_EDGES.map((edge) => ({
    edge,
    name: EDGE_NAMES[edge],
    unit: edge === 'left' || edge === 'right' ? 'column' : 'row',
    line: lineName(edge),
    canAdd: Boolean(resizedSize(props.grid, edge, 1)),
    canRemove: Boolean(resizedSize(props.grid, edge, -1)),
  })),
)

function resize(edge: GridEdge, count: number): void {
  const before = { columns: props.grid.columns, rows: props.grid.rows }
  if (gridStore.resize(edge, count)) emit('resized', edge, count, before)
}

// Removing a row or column with content asks first.
const confirmOpen = ref(false)
const pending = ref<{
  edge: GridEdge
  line: string
  unit: string
  labels: string[]
  description: string
}>()

function askToRemove(edge: GridEdge): void {
  const labels = labelsAtEdge(props.grid, edge).filter((l) => props.grid.squares[l])
  if (!labels.length) return resize(edge, -1)
  const unit = edge === 'left' || edge === 'right' ? 'column' : 'row'
  const count = labels.length === 1 ? '1 square' : `${labels.length} squares`
  pending.value = {
    edge,
    line: lineName(edge),
    unit,
    labels,
    description: `${count} in this ${unit} ${labels.length === 1 ? 'has' : 'have'} content, which is removed with it. Undo puts it back.`,
  }
  confirmOpen.value = true
}

function confirmRemove(): void {
  if (pending.value) resize(pending.value.edge, -1)
  confirmOpen.value = false
}
</script>
