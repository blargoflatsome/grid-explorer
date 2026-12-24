<template>
  <section v-if="shown && grid" aria-labelledby="token-panel-heading" class="space-y-4">
    <header class="flex items-start justify-between gap-2">
      <div class="flex items-center gap-2">
        <TokenSwatch
          :letters="shown.letters"
          :icon="shown.icon"
          :color="shown.color"
          :text-color="shown.textColor"
        />
        <div>
          <h2 id="token-panel-heading" class="text-2xl font-semibold">{{ shown.name }}</h2>
          <p class="text-muted text-sm">
            On {{ token.square
            }}<template v-if="token.trail.length"> · trail of {{ token.trail.length }}</template>
          </p>
        </div>
      </div>
      <div class="flex">
        <UDropdownMenu :items="menuItems">
          <UButton
            icon="i-lucide-ellipsis-vertical"
            color="neutral"
            variant="ghost"
            :aria-label="`More for ${shown.name}`"
          />
        </UDropdownMenu>
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          :aria-label="`Close ${shown.name}`"
          @click="emit('close')"
        />
      </div>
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
        >Moves to <strong>{{ token.plannedMove }}</strong> when the clock moves on.</span
      >
      <UButton size="sm" color="neutral" variant="outline" @click="moveToPlan">Move there</UButton>
      <UButton size="sm" color="neutral" variant="ghost" @click="clearPlan">Clear plan</UButton>
    </p>

    <TimedEventList
      :targets="eventTargets"
      :editable="mode === 'edit'"
      heading-id="token-events-heading"
    />

    <PanelSection
      v-if="mode === 'edit' && token.kind === 'custom'"
      title="Token details"
      heading-id="token-details-heading"
    >
      <UForm :schema="customTokenSchema" :state="custom" class="space-y-3" @submit="saveCustom">
        <CustomTokenFields v-model="custom" />
        <UButton type="submit" size="sm" color="neutral" variant="outline">Save details</UButton>
      </UForm>
    </PanelSection>
  </section>
</template>

<script setup lang="ts">
import type { DropdownMenuItem, FormSubmitEvent } from '@nuxt/ui'
import {
  customTokenSchema,
  type CustomToken,
  type TimedEventTarget,
  type Token,
} from '#shared/schemas/grid'
import { singularUnit } from '#shared/utils/clock'
import { useTokens } from '../composables/useTokens'
import CustomTokenFields from './CustomTokenFields.vue'
import PanelSection from './PanelSection.vue'
import TimedEventList from './TimedEventList.vue'
import TokenSwatch from './TokenSwatch.vue'

export type TokenAction = 'move' | 'plan' | 'trail'

const props = defineProps<{ tokenId: string; mode: 'edit' | 'run' }>()
const emit = defineEmits<{ close: [] }>()
/** What clicking a square does while this token is open. */
const action = defineModel<TokenAction>('action', { required: true })

const gridStore = useGridStore()
const { tokenById } = useTokens()

const grid = computed(() => gridStore.grid)
const shown = computed(() => tokenById.value.get(props.tokenId))
const token = computed(() => shown.value!.token)
const eventTargets = computed<TimedEventTarget[]>(() => [{ kind: 'token', tokenId: props.tokenId }])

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
      return 'Click the square it moves to next. It moves there when the clock moves on (+1).'
    case 'trail':
      return `Click squares in order, oldest first. The last one is 1 ${singularUnit(unit)} old, and each one before it a step older.`
    default:
      return 'Click a square on the map, or drag the token, to move it there.'
  }
})

const update = (change: (t: Token) => Token) => gridStore.updateToken(props.tokenId, change)

const clearPlan = () => update((t) => ({ ...t, plannedMove: undefined }))
const clearTrail = () => update((t) => ({ ...t, trail: [] }))

function moveToPlan(): void {
  if (token.value.plannedMove) gridStore.moveToken(props.tokenId, token.value.plannedMove)
}

function remove(): void {
  gridStore.removeToken(props.tokenId)
  emit('close')
}

/** Undo brings back a cleared trail or a removed token, so neither needs a confirm. */
const menuItems = computed<DropdownMenuItem[]>(() => [
  ...(token.value.trail.length
    ? [{ label: 'Clear trail', icon: 'i-lucide-eraser', onSelect: clearTrail }]
    : []),
  { label: 'Remove token', icon: 'i-lucide-trash-2', color: 'error' as const, onSelect: remove },
])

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
