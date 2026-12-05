<template>
  <PanelSection title="Tracking" :heading-id="headingId" :badge="blocks.length">
    <p class="text-muted text-sm">
      DC {{ settings.dc }}: success {{ ranges.success }}, near miss {{ ranges.nearMiss }}, failure
      {{ ranges.failure }}.
    </p>
    <p v-if="!blocks.length" class="text-muted text-sm">
      No monsters on this grid to track. Place a monster token to see its clues here.
    </p>
    <div
      v-for="block in blocks"
      :key="block.id"
      class="border-default space-y-2 rounded-md border p-3"
    >
      <h4 class="font-semibold">{{ block.name }}: {{ block.where }}</h4>
      <dl class="space-y-1 text-sm">
        <div v-for="tier in TIERS" :key="tier.key">
          <dt class="text-muted inline">{{ tier.label }}:</dt>
          <dd class="ms-1 inline whitespace-pre-line">{{ block.clues[tier.key] }}</dd>
        </div>
      </dl>
    </div>

    <details v-if="editable" class="space-y-2" :open="hasOverrides">
      <summary class="cursor-pointer font-semibold">This square's own clues</summary>
      <p class="text-muted text-sm">
        Text here replaces that tier for every monster type, such as a planted false lead. {age},
        {direction} and {count} work here too.
      </p>
      <UFormField v-for="tier in TIERS" :key="tier.key" :label="`Tracking: ${tier.label}`">
        <UTextarea
          :model-value="square.tracking?.[tier.key] ?? ''"
          autoresize
          :rows="1"
          class="w-full"
          @update:model-value="setOverride(tier.key, String($event))"
        />
      </UFormField>
    </details>
  </PanelSection>
</template>

<script setup lang="ts">
import { readTracking, tierRanges, trackedTypes, trackingClues } from '#shared/utils/tracking'
import type { TrackingReading, TrackingTier } from '#shared/utils/tracking'
import { TIERS } from '../utils/labels'
import PanelSection from './PanelSection.vue'

const props = defineProps<{ label: string; editable: boolean; headingId: string }>()

const gridStore = useGridStore()
const library = useLibraryStore()

const square = computed(() => gridStore.square(props.label))
const settings = computed(() => gridStore.grid!.tracking)
const ranges = computed(() => tierRanges(settings.value))
const hasOverrides = computed(() => Boolean(square.value.tracking))

function where(reading: TrackingReading): string {
  switch (reading.situation) {
    case 'onSquare':
      return reading.count === 1 ? 'on this square' : `${reading.count} on this square`
    case 'onTrail':
      return `on its trail, heading ${reading.direction ?? 'nowhere clear'}`
    case 'nearby':
      return `nearby, to the ${reading.direction ?? 'side'}`
    case 'nowhere':
      return 'nowhere near'
  }
}

/** One clue block per monster type with a copy on the grid. */
const blocks = computed(() => {
  const g = gridStore.grid
  if (!g) return []
  const biomeNote = library.biomeById.get(square.value.biomeId)?.trackingNote
  return trackedTypes(library.monsters, g.tokens).map((type) => {
    const reading = readTracking(props.label, g.tokens, type, g.clock.current)
    return {
      id: type.id,
      name: type.name,
      where: where(reading),
      clues: trackingClues(reading, type, square.value.tracking, biomeNote),
    }
  })
})

function setOverride(tier: TrackingTier, text: string): void {
  gridStore.updateSquare(
    props.label,
    { tracking: { ...square.value.tracking, [tier]: text } },
    { mergeKey: `${props.label}:tracking:${tier}` },
  )
}
</script>
