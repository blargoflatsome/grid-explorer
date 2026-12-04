<template>
  <section :aria-labelledby="headingId" class="space-y-6">
    <header class="flex items-start justify-between gap-2">
      <div>
        <h2 :id="headingId" class="text-2xl font-semibold">Square {{ label }}</h2>
        <p class="text-muted text-sm">{{ biome?.name ?? 'Unknown biome' }}</p>
      </div>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        :aria-label="`Close square ${label}`"
        @click="emit('close')"
      />
    </header>

    <div class="space-y-4">
      <UFormField label="Biome" :description="biome?.description || undefined">
        <USelect v-model="biomeId" :items="biomeItems" class="w-full" />
      </UFormField>
      <UAlert
        v-if="biome?.rule"
        color="neutral"
        variant="subtle"
        icon="i-lucide-dices"
        title="Biome rule"
        :description="biome.rule.reminder"
      />

      <UFormField label="Title" hint="Shown on the square" :help="`Up to ${TITLE_MAX} characters.`">
        <UInput v-model="title" :maxlength="TITLE_MAX" class="w-full" />
      </UFormField>

      <UFormField label="Marker">
        <USelect v-model="marker" :items="markerItems" class="w-full" />
      </UFormField>

      <UFormField label="Write-up" help="What's here, read-aloud text, loot, quest items.">
        <UTextarea v-model="writeUp" autoresize :rows="3" class="w-full" />
      </UFormField>
    </div>

    <SquareEncounters :label="label" />

    <SquareDirections :label="label" />

    <section aria-labelledby="square-notes-heading" class="space-y-2">
      <h3 id="square-notes-heading" class="text-lg font-semibold">Notes</h3>
      <UFormField label="DM notes" help="For running the square. Editable in both modes.">
        <UTextarea v-model="notes" autoresize :rows="3" class="w-full" />
      </UFormField>
    </section>

    <SquareLinks :label="label" />
  </section>
</template>

<script setup lang="ts">
import type { Marker, Square } from '#shared/schemas/grid'
import { MARKERS } from '#shared/utils/markers'
import { NONE } from '../utils/labels'
import SquareDirections from './SquareDirections.vue'
import SquareEncounters from './SquareEncounters.vue'
import SquareLinks from './SquareLinks.vue'

const props = defineProps<{ label: string }>()
const emit = defineEmits<{ close: [] }>()

const TITLE_MAX = 80
const headingId = 'square-panel-heading'

const gridStore = useGridStore()
const library = useLibraryStore()

const square = computed(() => gridStore.square(props.label))
const biome = computed(() => library.biomeById.get(square.value.biomeId))

/** A two-way binding to one text field of the square. */
function textField(key: 'title' | 'writeUp' | 'notes') {
  return computed({
    get: () => square.value[key] ?? '',
    set: (value: string) => gridStore.updateSquare(props.label, { [key]: value }),
  })
}
const title = textField('title')
const writeUp = textField('writeUp')
const notes = textField('notes')

const biomeId = computed({
  get: () => square.value.biomeId,
  set: (value: string) => gridStore.updateSquare(props.label, { biomeId: value }),
})
const biomeItems = computed(() => library.biomes.map((b) => ({ label: b.name, value: b.id })))

const marker = computed({
  get: () => square.value.marker ?? NONE,
  set: (value: string) =>
    gridStore.updateSquare(props.label, {
      marker: value === NONE ? undefined : (value as Marker),
    } satisfies Partial<Square>),
})
const markerItems = [
  { label: 'None', value: NONE },
  ...Object.entries(MARKERS).map(([value, m]) => ({ label: `${m.symbol}  ${m.label}`, value })),
]
</script>
