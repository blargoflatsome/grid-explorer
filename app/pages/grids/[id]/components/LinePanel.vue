<template>
  <section aria-labelledby="line-panel-heading" class="space-y-6">
    <header class="flex items-start justify-between gap-2">
      <h2 id="line-panel-heading" class="text-2xl font-semibold">Drawing</h2>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        aria-label="Stop drawing"
        @click="emit('close')"
      />
    </header>

    <div role="group" aria-label="Draw tool" class="flex gap-1">
      <UButton
        v-for="option in TOOLS"
        :key="option.value"
        :icon="option.icon"
        size="sm"
        :color="tool === option.value ? 'primary' : 'neutral'"
        :variant="tool === option.value ? 'solid' : 'outline'"
        :aria-pressed="tool === option.value"
        @click="tool = option.value"
      >
        {{ option.label }}
      </UButton>
    </div>

    <UFormField v-if="tool === 'add'" label="Line style">
      <USelect v-model="styleId" :items="styleItems" class="w-full" />
    </UFormField>

    <section v-if="selected" aria-labelledby="selected-line-heading" class="space-y-3">
      <h3 id="selected-line-heading" class="text-lg font-semibold">Selected line</h3>
      <UFormField label="Style">
        <USelect
          :model-value="selected.styleId"
          :items="styleItems"
          class="w-full"
          @update:model-value="gridStore.updateLine(selected.id, { styleId: String($event) })"
        />
      </UFormField>
      <p class="text-muted text-sm">{{ crossing(selected) }}</p>
      <UButton icon="i-lucide-trash-2" color="error" variant="outline" size="sm" @click="remove">
        Delete line
      </UButton>
    </section>

    <section aria-labelledby="line-list-heading" class="space-y-2">
      <h3 id="line-list-heading" class="text-lg font-semibold">Lines on this grid</h3>
      <p v-if="!lines.length" class="text-muted text-sm">None yet.</p>
      <ul v-else class="space-y-1 text-sm">
        <li v-for="line in lines" :key="line.id" class="flex items-center justify-between gap-2">
          <span>
            <span class="font-semibold">{{ styleName(line.styleId) }}</span>
            <span class="text-muted"> · {{ crossing(line) }}</span>
          </span>
          <UButton
            size="xs"
            :color="line.id === selectedId ? 'primary' : 'neutral'"
            variant="outline"
            :aria-pressed="line.id === selectedId"
            :aria-label="`Select ${styleName(line.styleId)}, ${crossing(line)}`"
            @click="select(line.id)"
          >
            Select
          </UButton>
        </li>
      </ul>
    </section>
  </section>
</template>

<script setup lang="ts">
import type { Line } from '#shared/schemas/grid'
import { squaresCrossed } from '#shared/utils/lines'

const emit = defineEmits<{ close: [] }>()
const tool = defineModel<'add' | 'edit'>('tool', { required: true })
const styleId = defineModel<string>('styleId', { required: true })
const selectedId = defineModel<string>('selectedId')

const gridStore = useGridStore()
const library = useLibraryStore()

const TOOLS = [
  { value: 'add' as const, label: 'Draw a line', icon: 'i-lucide-pen-line' },
  { value: 'edit' as const, label: 'Edit lines', icon: 'i-lucide-mouse-pointer-2' },
]

const lines = computed(() => gridStore.grid?.lines ?? [])
const selected = computed(() => lines.value.find((l) => l.id === selectedId.value))
const styleItems = computed(() => library.lineStyles.map((s) => ({ label: s.name, value: s.id })))
const styleName = (id: string) => library.lineStyleById.get(id)?.name ?? 'Unknown style'

/** "Crosses B2 to D4" or "Off the grid". */
function crossing(line: Line): string {
  const g = gridStore.grid
  const squares = g ? squaresCrossed(line.points, g) : []
  if (!squares.length) return 'Off the grid'
  return squares.length === 1
    ? `On ${squares[0]}`
    : `Crosses ${squares[0]} to ${squares.at(-1)} (${squares.length} squares)`
}

function select(id: string): void {
  tool.value = 'edit'
  selectedId.value = selectedId.value === id ? undefined : id
}

function remove(): void {
  if (!selected.value) return
  gridStore.removeLine(selected.value.id)
  selectedId.value = undefined
}
</script>
