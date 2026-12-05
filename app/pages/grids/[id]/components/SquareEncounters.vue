<template>
  <PanelSection title="Encounters" heading-id="square-encounters-heading" :badge="count">
    <UFormField
      label="Story options"
      help="In Run mode you pick which one happens. The app never picks for you."
    >
      <USelectMenu
        v-model="encounterIds"
        :items="encounterItems"
        value-key="value"
        multiple
        placeholder="Add encounters"
        class="w-full"
      />
    </UFormField>

    <ul v-if="chosen.length" class="space-y-3">
      <li
        v-for="item in chosen"
        :key="item.encounterId"
        class="border-default space-y-2 rounded-md border p-3"
      >
        <p class="font-semibold">{{ item.title }}</p>
        <p v-if="item.description" class="text-muted text-sm">{{ item.description }}</p>
        <UFormField :label="`Reminder for ${item.title}`" size="sm">
          <USelect
            :model-value="item.when ?? NONE"
            :items="whenItems"
            class="w-full"
            @update:model-value="setEncounterWhen(item.encounterId, $event)"
          />
        </UFormField>
      </li>
    </ul>

    <div class="grid grid-cols-2 gap-3">
      <UFormField label="Encounter table" help="Rolled in Run mode.">
        <USelect v-model="tableId" :items="tableItems" class="w-full" />
      </UFormField>
      <UFormField v-if="square.encounterTable" label="Table reminder">
        <USelect v-model="tableWhen" :items="whenItems" class="w-full" />
      </UFormField>
    </div>
  </PanelSection>
</template>

<script setup lang="ts">
import type { EncounterWhen } from '#shared/schemas/grid'
import { useSquareMenus } from '../composables/useSquareMenus'
import { WHEN_LABELS } from '../utils/labels'
import PanelSection from './PanelSection.vue'

const props = defineProps<{ label: string }>()

const gridStore = useGridStore()
const library = useLibraryStore()
const { tableItems } = useSquareMenus()

const square = computed(() => gridStore.square(props.label))

const toWhen = (value: string): EncounterWhen | undefined =>
  value === NONE ? undefined : (value as EncounterWhen)

const whenItems = [
  { label: 'No reminder', value: NONE },
  ...Object.entries(WHEN_LABELS).map(([value, label]) => ({ label, value })),
]

const encounterItems = computed(() =>
  library.encounters.map((e) => ({ label: e.title, value: e.id })),
)

const encounterIds = computed({
  get: () => square.value.encounters?.map((e) => e.encounterId) ?? [],
  set: (ids: string[]) => {
    const old = new Map(square.value.encounters?.map((e) => [e.encounterId, e]))
    gridStore.updateSquare(props.label, {
      encounters: ids.map((encounterId) => old.get(encounterId) ?? { encounterId }),
    })
  },
})

const chosen = computed(() =>
  (square.value.encounters ?? []).map((e) => {
    const encounter = library.encounterById.get(e.encounterId)
    return {
      ...e,
      title: encounter?.title ?? `Unknown encounter (${e.encounterId})`,
      description: encounter?.description,
    }
  }),
)

const count = computed(
  () => (square.value.encounters?.length ?? 0) + (square.value.encounterTable ? 1 : 0),
)

function setEncounterWhen(encounterId: string, value: string): void {
  gridStore.updateSquare(props.label, {
    encounters: square.value.encounters?.map((e) =>
      e.encounterId === encounterId ? { encounterId, when: toWhen(value) } : e,
    ),
  })
}

const tableId = computed({
  get: () => square.value.encounterTable?.tableId ?? NONE,
  set: (value: string) =>
    gridStore.updateSquare(props.label, {
      encounterTable:
        value === NONE ? undefined : { tableId: value, when: square.value.encounterTable?.when },
    }),
})

const tableWhen = computed({
  get: () => square.value.encounterTable?.when ?? NONE,
  set: (value: string) => {
    const table = square.value.encounterTable
    if (table)
      gridStore.updateSquare(props.label, { encounterTable: { ...table, when: toWhen(value) } })
  },
})
</script>
