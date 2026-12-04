<template>
  <section aria-labelledby="bulk-panel-heading" class="space-y-6">
    <header class="flex items-start justify-between gap-2">
      <div>
        <h2 id="bulk-panel-heading" class="text-2xl font-semibold">
          {{ labels.length }} squares selected
        </h2>
        <p class="text-muted text-sm">{{ labelList }}</p>
      </div>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        aria-label="Clear selection"
        @click="emit('close')"
      />
    </header>

    <p class="text-muted text-sm">
      A change here applies to every selected square straight away. "Mixed" means the squares
      differ.
    </p>

    <div class="space-y-4">
      <UFormField label="Biome">
        <USelect v-model="biomeId" :items="biomeItems" placeholder="Mixed" class="w-full" />
      </UFormField>
      <UFormField label="Marker">
        <USelect v-model="marker" :items="markerItems" placeholder="Mixed" class="w-full" />
      </UFormField>
      <UFormField label="Encounter table">
        <USelect v-model="tableId" :items="tableItems" placeholder="Mixed" class="w-full" />
      </UFormField>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Marker } from '#shared/schemas/grid'
import { NONE } from '../utils/labels'
import { useSquareMenus } from '../composables/useSquareMenus'

const props = defineProps<{ labels: string[] }>()
const emit = defineEmits<{ close: [] }>()

const gridStore = useGridStore()
const { biomeItems, markerItems, tableItems } = useSquareMenus()

/** How many labels to list before "and N more". */
const LIST_LENGTH = 12
const labelList = computed(() => {
  const shown = props.labels.slice(0, LIST_LENGTH).join(', ')
  const more = props.labels.length - LIST_LENGTH
  return more > 0 ? `${shown} and ${more} more` : shown
})

/** The value every selected square shares, or undefined when they differ. */
function shared(read: (label: string) => string): string | undefined {
  const values = new Set(props.labels.map(read))
  return values.size === 1 ? [...values][0] : undefined
}

const biomeId = computed({
  get: () => shared((l) => gridStore.square(l).biomeId),
  set: (value: string | undefined) => {
    if (value) gridStore.updateSquares(props.labels, { biomeId: value })
  },
})

const marker = computed({
  get: () => shared((l) => gridStore.square(l).marker ?? NONE),
  set: (value: string | undefined) => {
    if (!value) return
    gridStore.updateSquares(props.labels, {
      marker: value === NONE ? undefined : (value as Marker),
    })
  },
})

const tableId = computed({
  get: () => shared((l) => gridStore.square(l).encounterTable?.tableId ?? NONE),
  set: (value: string | undefined) => {
    if (!value) return
    // A square that already has this table keeps its reminder.
    gridStore.updateSquares(props.labels, (square) => ({
      encounterTable:
        value === NONE
          ? undefined
          : {
              tableId: value,
              when:
                square.encounterTable?.tableId === value ? square.encounterTable.when : undefined,
            },
    }))
  },
})
</script>
