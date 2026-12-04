<template>
  <section :aria-labelledby="headingId" class="space-y-6">
    <header class="flex items-start justify-between gap-2">
      <div>
        <h2 :id="headingId" class="text-2xl font-semibold">
          Square {{ label }}<span v-if="square.title">: {{ square.title }}</span>
        </h2>
        <p class="text-muted text-sm">
          {{ biome?.name ?? 'Unknown biome' }}<span v-if="markerLabel"> · {{ markerLabel }}</span>
        </p>
      </div>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        :aria-label="`Close square ${label}`"
        @click="emit('close')"
      />
    </header>

    <ul v-if="alwaysReminders.length" class="space-y-2">
      <li v-for="reminder in alwaysReminders" :key="reminder">
        <UAlert color="warning" variant="subtle" icon="i-lucide-bell" :title="reminder" />
      </li>
    </ul>

    <section v-if="biome" aria-labelledby="run-biome-heading" class="space-y-2">
      <h3 id="run-biome-heading" class="text-lg font-semibold">{{ biome.name }}</h3>
      <p v-if="biome.description" class="text-muted text-sm">{{ biome.description }}</p>
      <div v-if="biome.rule" class="border-default space-y-2 rounded-md border p-3">
        <p><span class="font-semibold">Rule:</span> {{ biome.rule.reminder }}</p>
        <UButton
          v-if="biome.rule.die"
          icon="i-lucide-dices"
          color="neutral"
          variant="outline"
          size="sm"
          @click="rollBiomeRule"
        >
          Roll {{ dieName(biome.rule.die) }}
        </UButton>
      </div>
    </section>

    <section v-if="square.writeUp" aria-labelledby="run-writeup-heading" class="space-y-2">
      <h3 id="run-writeup-heading" class="text-lg font-semibold">Write-up</h3>
      <p class="whitespace-pre-line">{{ square.writeUp }}</p>
    </section>

    <section
      v-if="storyOptions.length || table"
      aria-labelledby="run-encounters-heading"
      class="space-y-3"
    >
      <h3 id="run-encounters-heading" class="text-lg font-semibold">Encounters</h3>

      <template v-if="storyOptions.length">
        <p class="text-muted text-sm">Story options. Pick the one that happens.</p>
        <ul class="space-y-2">
          <li
            v-for="option in storyOptions"
            :key="option.encounterId"
            class="border-default space-y-1 rounded-md border p-3"
            :class="{ 'border-primary': picked === option.encounterId }"
          >
            <p class="font-semibold">{{ option.title }}</p>
            <p v-if="option.description" class="text-muted text-sm">{{ option.description }}</p>
            <p v-if="option.when" class="text-muted text-xs">
              Reminder: {{ WHEN_LABELS[option.when] }}
            </p>
            <UButton
              :icon="picked === option.encounterId ? 'i-lucide-check' : 'i-lucide-hand'"
              :color="picked === option.encounterId ? 'primary' : 'neutral'"
              variant="outline"
              size="sm"
              :aria-pressed="picked === option.encounterId"
              @click="pick(option)"
            >
              This happens
            </UButton>
          </li>
        </ul>
      </template>

      <div v-if="table" class="border-default space-y-2 rounded-md border p-3">
        <p><span class="font-semibold">Table:</span> {{ table.name }} ({{ dieName(table.die) }})</p>
        <p v-if="square.encounterTable?.when" class="text-muted text-xs">
          Reminder: {{ WHEN_LABELS[square.encounterTable.when] }}
        </p>
        <UButton
          icon="i-lucide-dices"
          color="neutral"
          variant="outline"
          size="sm"
          @click="rollEncounterTable"
        >
          Roll on {{ table.name }}
        </UButton>
      </div>
    </section>

    <!-- The latest roll on this square, read out when it changes. -->
    <div role="status" aria-live="polite">
      <UAlert
        v-if="lastRoll"
        color="primary"
        variant="subtle"
        icon="i-lucide-dices"
        :title="lastRoll.title"
        :description="lastRoll.result"
      />
      <UButton
        v-if="rolledMonster"
        icon="i-lucide-paw-print"
        color="neutral"
        variant="outline"
        size="sm"
        class="mt-2"
        :disabled="!canPlaceMonster"
        @click="placeRolledMonster"
      >
        {{
          canPlaceMonster
            ? `Place ${rolledMonster.name} on ${label}`
            : `All ${rolledMonster.name} tokens are placed`
        }}
      </UButton>
    </div>

    <SquareTracking :label="label" :editable="false" heading-id="run-tracking-heading" />

    <section v-if="directions.length" aria-labelledby="run-directions-heading" class="space-y-3">
      <h3 id="run-directions-heading" class="text-lg font-semibold">Exploring</h3>
      <div v-for="direction in directions" :key="direction.label" class="space-y-1">
        <h4 class="font-semibold">{{ direction.label }}</h4>
        <dl class="space-y-1 text-sm">
          <div v-for="tier in direction.tiers" :key="tier.label">
            <dt class="text-muted inline">{{ tier.label }}:</dt>
            <dd class="ms-1 inline whitespace-pre-line">{{ tier.text }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <TimedEventList
      v-if="hasEvents"
      :targets="eventTargets"
      :editable="false"
      heading-id="run-events-heading"
    />

    <SquareLines :label="label" heading-id="run-lines-heading" />

    <SquareNotes :label="label" />

    <section v-if="square.links?.length" aria-labelledby="run-links-heading" class="space-y-2">
      <h3 id="run-links-heading" class="text-lg font-semibold">Links</h3>
      <ul class="space-y-1">
        <li v-for="link in square.links" :key="link.url">
          <ULink
            :to="link.url"
            target="_blank"
            rel="noopener noreferrer"
            class="text-primary inline-flex items-center gap-1 hover:underline"
          >
            {{ link.label }}
            <UIcon name="i-lucide-external-link" aria-hidden="true" />
            <span class="sr-only">(opens in a new tab)</span>
          </ULink>
        </li>
      </ul>
    </section>
  </section>
</template>

<script setup lang="ts">
import { directionSchema, type EncounterWhen, type TimedEventTarget } from '#shared/schemas/grid'
import { timedEventIsFor } from '#shared/utils/clock'
import type { Die } from '#shared/schemas/library'
import { MARKERS } from '#shared/utils/markers'
import { describeRoll, rollRule, rollTable } from '#shared/utils/rolls'
import { nextMonsterNumber } from '#shared/utils/tokens'
import { DIRECTION_LABELS, TIERS, WHEN_LABELS } from '../utils/labels'
import SquareLines from './SquareLines.vue'
import SquareNotes from './SquareNotes.vue'
import SquareTracking from './SquareTracking.vue'
import TimedEventList from './TimedEventList.vue'

const props = defineProps<{ label: string }>()
const emit = defineEmits<{ close: [] }>()

const headingId = 'square-run-heading'

const gridStore = useGridStore()
const library = useLibraryStore()

const square = computed(() => gridStore.square(props.label))
const biome = computed(() => library.biomeById.get(square.value.biomeId))
const eventTargets = computed<TimedEventTarget[]>(() => [
  { kind: 'square', square: props.label },
  { kind: 'biome', biomeId: square.value.biomeId },
])
const hasEvents = computed(() =>
  (gridStore.grid?.timedEvents ?? []).some((e) =>
    timedEventIsFor(e, { square: props.label, biomeId: square.value.biomeId }),
  ),
)
const markerLabel = computed(() => (square.value.marker ? MARKERS[square.value.marker].label : ''))
const table = computed(() => {
  const id = square.value.encounterTable?.tableId
  return id ? library.encounterTableById.get(id) : undefined
})

const dieName = (die: Die) => (die === 'pick' ? 'pick one' : die)

const storyOptions = computed(() =>
  (square.value.encounters ?? []).map((e) => {
    const encounter = library.encounterById.get(e.encounterId)
    return {
      encounterId: e.encounterId,
      when: e.when,
      title: encounter?.title ?? `Unknown encounter (${e.encounterId})`,
      description: encounter?.description ?? '',
    }
  }),
)

/** Reminders set to "always" show at the top of the square. */
const alwaysReminders = computed(() => {
  const isAlways = (when?: EncounterWhen) => when === 'always'
  return [
    ...storyOptions.value.filter((o) => isAlways(o.when)).map((o) => `Remember: ${o.title}`),
    ...(table.value && isAlways(square.value.encounterTable?.when)
      ? [`Remember: roll on ${table.value.name}`]
      : []),
  ]
})

const directions = computed(() =>
  directionSchema.options
    .map((direction) => ({
      label: DIRECTION_LABELS[direction],
      tiers: TIERS.map((tier) => ({
        label: tier.label,
        text: square.value.directions?.[direction]?.[tier.key]?.trim() ?? '',
      })).filter((tier) => tier.text),
    }))
    .filter((direction) => direction.tiers.length),
)

// Rolls and picks: shown here and kept in the grid's roll history.
const lastRoll = ref<{ title: string; result: string; monsterTypeId?: string }>()
const picked = ref<string>()

function log(title: string, result: string, monsterTypeId?: string): void {
  lastRoll.value = { title, result, monsterTypeId }
  gridStore.addRoll({ square: props.label, title, result })
}

function pick(option: { encounterId: string; title: string; description: string }): void {
  picked.value = option.encounterId
  log(
    'Story option',
    option.description ? `${option.title}: ${option.description}` : option.title,
    library.encounterById.get(option.encounterId)?.monsterTypeId,
  )
}

function rollEncounterTable(): void {
  if (!table.value) return
  const result = rollTable(table.value.id, library.encounterTableById)
  const steps = result.steps
    .map((step) => {
      const choices = library.encounterTableById.get(step.tableId)?.entries.length
      return `${step.tableName}, ${describeRoll(step.die, step.roll, choices)}`
    })
    .join(' → ')
  const encounter = result.encounterId ? library.encounterById.get(result.encounterId) : undefined
  const outcome = encounter
    ? `${encounter.title}${encounter.description ? `: ${encounter.description}` : ''}`
    : result.encounterId
      ? `Unknown encounter (${result.encounterId})`
      : (result.problem ?? 'No result.')
  log(`Rolled on ${table.value.name}`, `${steps}. ${outcome}`, encounter?.monsterTypeId)
}

// A rolled or picked encounter that links a monster type can place it here with one click.
const rolledMonster = computed(() =>
  lastRoll.value?.monsterTypeId ? library.monsterById.get(lastRoll.value.monsterTypeId) : undefined,
)
const canPlaceMonster = computed(() => {
  const type = rolledMonster.value
  return Boolean(type && nextMonsterNumber(gridStore.grid?.tokens ?? [], type.id, type.maxCount))
})

function placeRolledMonster(): void {
  if (rolledMonster.value) gridStore.placeMonster(rolledMonster.value.id, props.label)
}

function rollBiomeRule(): void {
  const rule = biome.value?.rule
  const result = rule ? rollRule(rule) : undefined
  if (!rule || !result) return
  log(
    `${biome.value!.name} rule`,
    `${describeRoll(result.die, result.roll, rule.outcomes.length)}. ${result.outcome ?? 'Nothing happens on this roll.'}`,
  )
}
</script>
