<template>
  <section aria-labelledby="square-directions-heading" class="space-y-3">
    <div class="flex items-center justify-between gap-2">
      <h3 id="square-directions-heading" class="text-lg font-semibold">Exploring</h3>
      <UButton
        icon="i-lucide-wand-sparkles"
        color="neutral"
        variant="outline"
        size="sm"
        @click="suggest"
      >
        Suggest from neighbours
      </UButton>
    </div>
    <p class="text-muted text-sm">
      What the party learns exploring or looking each way from here. Any of these can be blank.
    </p>
    <p class="text-muted text-sm empty:hidden" aria-live="polite">{{ suggestMessage }}</p>

    <UTabs :items="tabs" :unmount-on-hide="false" variant="link" class="w-full">
      <template #content="{ item }">
        <div class="space-y-3 pt-2">
          <p class="text-muted text-sm">
            <template v-if="item.neighbour">Toward {{ item.neighbour }}.</template>
            <template v-else>
              This is the grid's edge. Write what lies beyond it, if anything.
            </template>
          </p>
          <UFormField v-for="tier in TIERS" :key="tier.key" :label="`${item.label}: ${tier.label}`">
            <UTextarea
              :model-value="text(item.value)[tier.key] ?? ''"
              autoresize
              :rows="2"
              class="w-full"
              @update:model-value="setText(item.value, tier.key, String($event))"
            />
          </UFormField>
        </div>
      </template>
    </UTabs>
  </section>
</template>

<script setup lang="ts">
import { directionSchema, type Direction, type DirectionText } from '#shared/schemas/grid'
import { directionIsBlank, suggestDirectionLine } from '#shared/utils/square-content'
import { DIRECTION_LABELS } from '../utils/labels'

const props = defineProps<{ label: string }>()

const gridStore = useGridStore()
const library = useLibraryStore()

const TIERS = [
  { key: 'success', label: 'Success' },
  { key: 'nearMiss', label: 'Near miss' },
  { key: 'failure', label: 'Failure' },
] as const

const square = computed(() => gridStore.square(props.label))

function neighbour(direction: Direction): string | undefined {
  const g = gridStore.grid
  return g ? neighbourLabel(props.label, direction, g.columns, g.rows) : undefined
}

const tabs = computed(() =>
  directionSchema.options.map((direction) => {
    const neighbourSquare = neighbour(direction)
    const filled = !directionIsBlank(square.value.directions?.[direction])
    return {
      value: direction,
      label: DIRECTION_LABELS[direction],
      // A word as well as a dot, so a filled direction is not shown by color alone.
      badge: filled
        ? { label: 'filled', color: 'neutral' as const, variant: 'soft' as const }
        : undefined,
      neighbour: neighbourSquare,
    }
  }),
)

function text(direction: Direction): DirectionText {
  return square.value.directions?.[direction] ?? {}
}

function setText(direction: Direction, tier: keyof DirectionText, value: string): void {
  gridStore.updateSquare(
    props.label,
    {
      directions: {
        ...square.value.directions,
        [direction]: { ...text(direction), [tier]: value },
      },
    },
    { mergeKey: `${props.label}:${direction}:${tier}` },
  )
}

const suggestMessage = ref('')

/** Fills each blank direction's Success text from the next square. Never overwrites text. */
function suggest(): void {
  const directions = { ...square.value.directions }
  const filled: string[] = []
  for (const direction of directionSchema.options) {
    const next = neighbour(direction)
    if (!next || !directionIsBlank(directions[direction])) continue
    const nextSquare = gridStore.square(next)
    const biomeName = library.biomeById.get(nextSquare.biomeId)?.name ?? 'unknown land'
    directions[direction] = {
      success: suggestDirectionLine(direction, { title: nextSquare.title, biomeName }),
    }
    filled.push(DIRECTION_LABELS[direction])
  }
  if (filled.length) gridStore.updateSquare(props.label, { directions })
  suggestMessage.value = filled.length
    ? `Filled the Success text for ${filled.join(', ')}.`
    : 'Nothing to fill: every direction already has text or is at the grid edge.'
}
</script>
