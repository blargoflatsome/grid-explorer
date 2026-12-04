<template>
  <section v-if="shown && grid" aria-labelledby="token-panel-heading" class="space-y-6">
    <header class="flex items-start justify-between gap-2">
      <div class="flex items-center gap-2">
        <TokenSwatch :letters="shown.letters" :color="shown.color" :text-color="shown.textColor" />
        <div>
          <h2 id="token-panel-heading" class="text-2xl font-semibold">{{ shown.name }}</h2>
          <p class="text-muted text-sm">
            On {{ token.square }}<template v-if="token.hidden"> · hidden from the grid</template>
          </p>
        </div>
      </div>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        :aria-label="`Close ${shown.name}`"
        @click="emit('close')"
      />
    </header>

    <div class="space-y-2">
      <div role="group" aria-label="What a square click does" class="flex flex-wrap gap-1">
        <UButton
          v-for="option in actionOptions"
          :key="option.value"
          :icon="option.icon"
          size="sm"
          :color="action === option.value ? 'primary' : 'neutral'"
          :variant="action === option.value ? 'solid' : 'outline'"
          :aria-pressed="action === option.value"
          @click="action = option.value"
        >
          {{ option.label }}
        </UButton>
      </div>
      <p class="text-muted text-sm">{{ actionHelp }}</p>
    </div>

    <p v-if="token.plannedMove" class="flex flex-wrap items-center gap-2">
      <span
        >Next move planned: <strong>{{ token.plannedMove }}</strong>.</span
      >
      <UButton size="sm" color="neutral" variant="outline" @click="moveToPlan">Move there</UButton>
      <UButton size="sm" color="neutral" variant="ghost" @click="clearPlan">Clear plan</UButton>
    </p>

    <USwitch
      :model-value="token.hidden"
      label="Hide from the grid"
      description="It stays in the token list and keeps its place."
      @update:model-value="setHidden"
    />

    <section aria-labelledby="token-party-heading" class="space-y-2">
      <h3 id="token-party-heading" class="text-lg font-semibold">
        {{ token.kind === 'party' ? 'Others from the party' : 'From the party' }}
      </h3>
      <p v-if="!party" class="text-muted text-sm">The party isn't on this grid.</p>
      <p v-else-if="token.kind !== 'party'">{{ describeOffset(party.square, token.square) }}.</p>
      <p v-else-if="!others.length" class="text-muted text-sm">No other tokens.</p>
      <ul v-else class="space-y-1 text-sm">
        <li v-for="other in others" :key="other.token.id">
          {{ other.name }}: {{ describeOffset(token.square, other.token.square) }}
        </li>
      </ul>
    </section>

    <section v-if="token.kind !== 'party'" aria-labelledby="token-trail-heading" class="space-y-2">
      <h3 id="token-trail-heading" class="text-lg font-semibold">Trail</h3>
      <p v-if="!token.trail.length" class="text-muted text-sm">
        {{ leavesTrail ? 'No trail yet. Each move adds the square it left.' : 'No trail.' }}
      </p>
      <template v-else>
        <ol class="space-y-1 text-sm">
          <li
            v-for="(step, index) in token.trail"
            :key="`${step.square}-${index}`"
            class="flex items-center justify-between gap-2"
          >
            <span>{{ step.square }} · {{ ageText(step.step) }}</span>
            <UButton
              icon="i-lucide-x"
              size="xs"
              color="neutral"
              variant="ghost"
              :aria-label="`Remove trail step ${index + 1}, ${step.square}`"
              @click="removeTrailStep(index)"
            />
          </li>
        </ol>
        <UButton size="sm" color="neutral" variant="outline" @click="clearTrail">
          Clear trail
        </UButton>
      </template>
    </section>

    <section aria-labelledby="token-history-heading" class="space-y-2">
      <h3 id="token-history-heading" class="text-lg font-semibold">Moves</h3>
      <p v-if="!token.history.length" class="text-muted text-sm">No moves yet.</p>
      <ol v-else class="space-y-1 text-sm">
        <li v-for="(move, index) in recentMoves" :key="index">
          {{ stepName(move.step, grid.clock.unit) }}: {{ move.from }} → {{ move.to }}
        </li>
      </ol>
    </section>

    <TimedEventList
      :targets="eventTargets"
      :editable="mode === 'edit'"
      heading-id="token-events-heading"
    />

    <UForm
      v-if="mode === 'edit' && token.kind === 'custom'"
      :schema="customTokenSchema"
      :state="custom"
      class="space-y-3"
      @submit="saveCustom"
    >
      <h3 class="text-lg font-semibold">Token details</h3>
      <CustomTokenFields v-model="custom" />
      <UButton type="submit" size="sm" color="neutral" variant="outline">Save details</UButton>
    </UForm>

    <UButton icon="i-lucide-trash-2" color="error" variant="outline" @click="remove">
      Remove token
    </UButton>
  </section>
</template>

<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import {
  customTokenSchema,
  type CustomToken,
  type TimedEventTarget,
  type Token,
} from '#shared/schemas/grid'
import { countUnits, singularUnit, stepName } from '#shared/utils/clock'
import { describeOffset, partyToken } from '#shared/utils/tokens'
import { useTokens } from '../composables/useTokens'
import CustomTokenFields from './CustomTokenFields.vue'
import TimedEventList from './TimedEventList.vue'
import TokenSwatch from './TokenSwatch.vue'

export type TokenAction = 'move' | 'plan' | 'trail'

const props = defineProps<{ tokenId: string; mode: 'edit' | 'run' }>()
const emit = defineEmits<{ close: [] }>()
/** What clicking a square does while this token is open. */
const action = defineModel<TokenAction>('action', { required: true })

const gridStore = useGridStore()
const library = useLibraryStore()
const { tokens, tokenById } = useTokens()

const grid = computed(() => gridStore.grid)
const shown = computed(() => tokenById.value.get(props.tokenId))
const token = computed(() => shown.value!.token)
const party = computed(() => partyToken(grid.value?.tokens ?? []))
const others = computed(() => tokens.value.filter((t) => t.token.kind !== 'party'))
const leavesTrail = computed(
  () =>
    token.value.kind === 'monster' &&
    library.monsterById.get(token.value.typeId ?? '')?.leavesTrail,
)
const eventTargets = computed<TimedEventTarget[]>(() => [{ kind: 'token', tokenId: props.tokenId }])
const recentMoves = computed(() => [...token.value.history].reverse().slice(0, 8))

const actionOptions = computed(() => [
  { value: 'move' as const, label: 'Move', icon: 'i-lucide-move' },
  { value: 'plan' as const, label: 'Plan next move', icon: 'i-lucide-footprints' },
  ...(props.mode === 'edit' && token.value.kind !== 'party'
    ? [{ value: 'trail' as const, label: 'Lay trail', icon: 'i-lucide-route' }]
    : []),
])

// Laying a trail is prep, so it is only offered in Edit mode.
watch(
  () => props.mode,
  (mode) => {
    if (mode === 'run' && action.value === 'trail') action.value = 'move'
  },
)

const actionHelp = computed(() => {
  const unit = grid.value?.clock.unit ?? 'hours'
  switch (action.value) {
    case 'plan':
      return 'Click the square it will move to next. It shows faintly on the grid.'
    case 'trail':
      return `Click squares in order, oldest first. The last one is 1 ${singularUnit(unit)} old, and each one before it a step older.`
    default:
      return 'Click a square on the map, or drag the token, to move it there.'
  }
})

function ageText(step: number): string {
  const age = (grid.value?.clock.current ?? 0) - step
  return `${countUnits(age, grid.value?.clock.unit ?? 'hours')} old`
}

const update = (change: (t: Token) => Token) => gridStore.updateToken(props.tokenId, change)

const setHidden = (hidden: boolean) => update((t) => ({ ...t, hidden }))
const clearPlan = () => update((t) => ({ ...t, plannedMove: undefined }))
const clearTrail = () => update((t) => ({ ...t, trail: [] }))
const removeTrailStep = (index: number) =>
  update((t) => ({ ...t, trail: t.trail.filter((_, i) => i !== index) }))

function moveToPlan(): void {
  if (token.value.plannedMove) gridStore.moveToken(props.tokenId, token.value.plannedMove)
}

function remove(): void {
  gridStore.removeToken(props.tokenId)
  emit('close')
}

// One-off tokens can be renamed and recolored in Edit mode.
const custom = ref<CustomToken>({ name: '', letters: '', color: '#000000' })
watch(
  () => props.tokenId,
  () => {
    custom.value = {
      name: token.value.name ?? '',
      letters: token.value.letters ?? '',
      color: token.value.color ?? '#000000',
    }
  },
  { immediate: true },
)

function saveCustom(event: FormSubmitEvent<CustomToken>): void {
  update((t) => ({ ...t, ...event.data }))
}
</script>
