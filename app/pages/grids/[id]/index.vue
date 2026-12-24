<template>
  <div class="flex h-dvh flex-col">
    <AppHeader>
      <template v-if="grid" #title>
        <h1 class="text-highlighted truncate text-lg font-semibold">{{ grid.name }}</h1>
        <p class="text-muted truncate text-xs">
          {{ grid.columns }} × {{ grid.rows }} squares<span v-if="grid.label">
            · {{ grid.label }}</span
          >
        </p>
      </template>
      <template v-if="grid" #actions>
        <p class="text-muted me-2 flex items-center gap-1 text-sm" role="status">
          <UIcon :name="saveStatus.icon" aria-hidden="true" />
          {{ saveStatus.text }}
        </p>
        <UFieldGroup role="group" aria-label="Mode">
          <UButton
            v-for="option in MODES"
            :key="option.value"
            :icon="option.icon"
            :color="mode === option.value ? 'primary' : 'neutral'"
            :variant="mode === option.value ? 'solid' : 'outline'"
            :aria-pressed="mode === option.value"
            @click="mode = option.value"
          >
            {{ option.label }}
          </UButton>
        </UFieldGroup>
        <UFieldGroup role="group" aria-label="History">
          <UTooltip text="Undo" :kbds="['meta', 'z']">
            <UButton
              icon="i-lucide-undo-2"
              color="neutral"
              variant="outline"
              aria-label="Undo"
              aria-keyshortcuts="Control+Z"
              :disabled="!gridStore.canUndo"
              @click="undo"
            />
          </UTooltip>
          <UTooltip text="Redo" :kbds="['meta', 'shift', 'z']">
            <UButton
              icon="i-lucide-redo-2"
              color="neutral"
              variant="outline"
              aria-label="Redo"
              aria-keyshortcuts="Control+Shift+Z Control+Y"
              :disabled="!gridStore.canRedo"
              @click="redo"
            />
          </UTooltip>
        </UFieldGroup>
        <GridMenu
          v-model:hidden-styles="hiddenStyles"
          :grid="grid"
          :mode="mode"
          @resized="moveSelection"
          @reset="onReset"
        />
      </template>
    </AppHeader>

    <UContainer v-if="loadError" class="py-6">
      <UAlert
        color="error"
        variant="subtle"
        title="This grid could not be opened"
        :description="loadError"
      />
    </UContainer>

    <div v-else-if="grid" class="flex min-h-0 flex-1">
      <main class="min-w-0 flex-1 space-y-3 overflow-auto p-4">
        <UAlert
          v-if="gridStore.saveState === 'error'"
          color="error"
          variant="subtle"
          title="Your last change was not saved"
          :description="gridStore.saveError"
          :actions="[{ label: 'Try again', onClick: () => gridStore.save() }]"
        />

        <SessionClock :clock="grid.clock" :editable="mode === 'edit'" @stepped="onStepped" />
        <ClockAlerts :reminders="stepReminders" />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <TokenBar
            :selected-id="selectedTokenId"
            :target-square="selection[0] ?? 'A1'"
            @select="selectToken"
          />
          <div v-if="mode === 'edit'" role="toolbar" aria-label="Map tools" class="flex gap-2">
            <UButton
              icon="i-lucide-pen-line"
              :color="drawing ? 'primary' : 'neutral'"
              :variant="drawing ? 'solid' : 'outline'"
              :aria-pressed="Boolean(drawing)"
              @click="toggleDrawing"
            >
              Draw lines
            </UButton>
            <UButton
              icon="i-lucide-paintbrush"
              :color="painting ? 'primary' : 'neutral'"
              :variant="painting ? 'solid' : 'outline'"
              :aria-pressed="painting"
              @click="togglePainting"
            >
              Paint biomes
            </UButton>
          </div>
        </div>

        <p class="sr-only" role="status">{{ historyMessage }}</p>
        <p class="sr-only" role="status">{{ moveMessage }}</p>

        <GridMap
          ref="map"
          v-model:selection="selection"
          v-model:selected-line-id="selectedLineId"
          :grid="grid"
          :biome-by-id="library.biomeById"
          :painting="painting"
          :single-select="mode === 'run'"
          :tokens="tokens"
          :selected-token-id="selectedTokenId"
          :token-clicks="Boolean(selectedTokenId) && !painting"
          :line-style-by-id="library.lineStyleById"
          :hidden-styles="hiddenStyles"
          :drawing="drawing"
          :draw-style-id="drawStyleId"
          @square-action="onSquareAction"
          @drop-token="moveTo"
          @select-token="selectToken"
          @paint="paint"
          @add-line="addLine"
          @move-point="movePoint"
          @delete-line="gridStore.removeLine"
        />
      </main>

      <aside
        :aria-label="panelLabel"
        class="border-default bg-muted w-96 shrink-0 space-y-4 overflow-y-auto border-l p-4"
      >
        <LinePanel
          v-if="drawing"
          v-model:tool="drawing"
          v-model:style-id="drawStyleId"
          v-model:selected-id="selectedLineId"
          @close="drawing = undefined"
        />
        <PaintPanel
          v-else-if="painting"
          v-model:biome-id="paintBiomeId"
          @close="painting = false"
        />
        <TokenPanel
          v-else-if="selectedTokenId"
          :key="selectedTokenId"
          v-model:action="tokenAction"
          :token-id="selectedTokenId"
          :mode="mode"
          @close="selectToken(undefined)"
        />
        <template v-else-if="mode === 'run'">
          <SquareRunPanel
            v-if="selection.length === 1"
            :key="selection[0]"
            :label="selection[0]!"
            @close="closePanel"
          />
          <p v-else class="text-muted">
            Pick a square to see what's there, roll its encounters and write notes.
          </p>
          <RollHistory :rolls="grid.rolls" />
        </template>
        <SquarePanel
          v-else-if="selection.length === 1"
          :key="selection[0]"
          :label="selection[0]!"
          @close="closePanel"
        />
        <BulkPanel v-else-if="selection.length > 1" :labels="selection" @close="closePanel" />
        <p v-else class="text-muted">
          Pick a square to see and edit what's there, or several to change them together.
        </p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { PARTY_TOKEN_ID } from '#shared/schemas/grid'
import { squareReminders } from '#shared/utils/square-content'
import { partyToken } from '#shared/utils/tokens'
import type { GridEdge, GridSize } from '#shared/utils/resize'
import type { Point } from '#shared/schemas/grid'
import GridMap from './components/GridMap.vue'
import GridMenu from './components/GridMenu.vue'
import LinePanel from './components/LinePanel.vue'
import BulkPanel from './components/BulkPanel.vue'
import ClockAlerts, { type StepReminders } from './components/ClockAlerts.vue'
import SessionClock from './components/SessionClock.vue'
import PaintPanel from './components/PaintPanel.vue'
import RollHistory from './components/RollHistory.vue'
import SquarePanel from './components/SquarePanel.vue'
import SquareRunPanel from './components/SquareRunPanel.vue'
import TokenBar from './components/TokenBar.vue'
import TokenPanel, { type TokenAction } from './components/TokenPanel.vue'
import { useTokens } from './composables/useTokens'
import { useEncounterTables } from './composables/useEncounterTables'

const route = useRoute()
const router = useRouter()
const gridStore = useGridStore()
const library = useLibraryStore()

const grid = computed(() => gridStore.grid)
const loadError = ref('')
const selection = ref<string[]>([])
const map = useTemplateRef('map')
const { tableById } = useEncounterTables()

try {
  await Promise.all([
    gridStore.load(String(route.params.id)),
    library.loadBiomes(),
    library.loadEncounters(),
    library.loadMonsters(),
    library.loadLineStyles(),
  ])
} catch (error) {
  loadError.value = errorMessage(error)
}

// Edit mode is for prep, Run mode for play at the table. The mode is kept in the address.
const mode = computed({
  get: () => (route.query.mode === 'run' ? 'run' : 'edit'),
  set: (value: 'edit' | 'run') => {
    if (value === 'run') {
      painting.value = false
      drawing.value = undefined
      selection.value = selection.value.slice(0, 1)
    }
    void router.replace({ query: { ...route.query, mode: value === 'run' ? 'run' : undefined } })
  },
})

const MODES = [
  { value: 'edit', label: 'Edit', icon: 'i-lucide-pencil-ruler' },
  { value: 'run', label: 'Run', icon: 'i-lucide-play' },
] as const

/** Names the side panel after what it shows. */
const panelLabel = computed(() => {
  if (drawing.value) return 'Drawing'
  if (painting.value) return 'Painting'
  if (selectedTokenId.value) return 'Token details'
  if (selection.value.length > 1) return 'Selected squares'
  return 'Square details'
})

function closePanel(): void {
  const label = selection.value[0]
  selection.value = []
  if (label) nextTick(() => map.value?.focusSquare(label))
}

// Tokens: open one from the token bar or the map, then click squares to move it, plan its next
// move or lay its trail. Any token can also be dragged.
const { tokens, tokenById } = useTokens()
const selectedTokenId = ref<string>()
const tokenAction = ref<TokenAction>('move')
const moveMessage = ref('')
const toast = useToast()

function selectToken(id: string | undefined): void {
  if (id && painting.value) painting.value = false
  if (id) drawing.value = undefined
  if (id !== selectedTokenId.value) tokenAction.value = 'move'
  selectedTokenId.value = id
}

// A token removed by Undo closes its panel.
watch(
  () => selectedTokenId.value && !gridStore.token(selectedTokenId.value),
  (gone) => {
    if (gone) selectedTokenId.value = undefined
  },
)

function onSquareAction(label: string): void {
  const id = selectedTokenId.value
  if (!id) return
  if (tokenAction.value === 'plan') {
    gridStore.updateToken(id, (t) => ({
      ...t,
      plannedMove: t.square === label ? undefined : label,
    }))
    moveMessage.value = `Next move planned: ${label}`
  } else if (tokenAction.value === 'trail') {
    gridStore.extendTrail(id, label)
    moveMessage.value = `Trail step added: ${label}`
  } else {
    moveTo(id, label)
  }
}

/** Moves a token. When the party enters a square, its "on entering" reminders show. */
function moveTo(id: string, label: string): void {
  gridStore.moveToken(id, label)
  const name = tokenById.value.get(id)?.name ?? 'Token'
  moveMessage.value = `${name} moved to ${label}`
  if (id === PARTY_TOKEN_ID) remindOnEntering(label)
}

/** Shows a square's "on entering" reminders when the party enters it. */
function remindOnEntering(label: string): void {
  const reminders = squareReminders(gridStore.square(label), 'entering', reminderNames)
  if (reminders.length) {
    toast.add({
      title: `The party entered ${label}`,
      description: reminders.join(' · '),
      icon: 'i-lucide-bell',
      color: 'warning',
    })
  }
}

const reminderNames = {
  encounter: (id: string) => library.encounterById.get(id)?.title ?? id,
  table: (id: string) => tableById.value.get(id)?.name ?? 'the table',
}

// The clock: when a step ends, the party's square gives its "end of a clock step" reminders.
const stepReminders = ref<StepReminders>()

function onStepped(delta: 1 | -1, left: number, moved: string[]): void {
  if (moved.length) {
    const moves = moved.map(
      (id) => `${tokenById.value.get(id)?.name ?? 'Token'} to ${gridStore.token(id)?.square}`,
    )
    moveMessage.value = `Planned moves made: ${moves.join(', ')}`
    toast.add({
      title: 'Planned moves made',
      description: moves.join(' · '),
      icon: 'i-lucide-footprints',
    })
  }
  // The step's reminders are for the square the party spent it on, before any planned move.
  const party = partyToken(grid.value?.tokens ?? [])
  const spentOn =
    grid.value?.log.at(-1)?.positions.find((p) => p.tokenId === PARTY_TOKEN_ID)?.square ??
    party?.square
  stepReminders.value =
    delta > 0 && spentOn
      ? {
          step: left,
          square: spentOn,
          items: squareReminders(gridStore.square(spentOn), 'clockStep', reminderNames),
        }
      : undefined
  if (party && moved.includes(PARTY_TOKEN_ID)) remindOnEntering(party.square)
}

/** After Reset to start, old step reminders no longer apply. */
function onReset(): void {
  stepReminders.value = undefined
}

// Paint mode: pick a biome, then click or drag across squares to paint them.
const painting = ref(false)
const paintBiomeId = ref('')

function togglePainting(): void {
  painting.value = !painting.value
  if (!painting.value) return
  drawing.value = undefined
  selection.value = []
  selectedTokenId.value = undefined
  // Start with a biome other than the grid's default, so the first stroke shows.
  paintBiomeId.value ||=
    library.biomes.find((b) => b.id !== grid.value?.defaultBiomeId)?.id ??
    library.biomes[0]?.id ??
    ''
}

function paint(label: string, stroke: number): void {
  if (paintBiomeId.value && gridStore.square(label).biomeId !== paintBiomeId.value) {
    gridStore.updateSquare(label, { biomeId: paintBiomeId.value }, { mergeKey: `paint:${stroke}` })
  }
}

// Drawing: roads, rivers and paths over the grid, in Edit mode. Layers show or hide each style.
const drawing = ref<'add' | 'edit'>()
const drawStyleId = ref('')
const selectedLineId = ref<string>()
const hiddenStyles = ref<string[]>([])

function toggleDrawing(): void {
  drawing.value = drawing.value ? undefined : 'add'
  if (!drawing.value) return
  painting.value = false
  selection.value = []
  selectedTokenId.value = undefined
  drawStyleId.value ||= library.lineStyles[0]?.id ?? ''
}

function addLine(points: Point[]): void {
  if (!drawStyleId.value) return
  gridStore.addLine(drawStyleId.value, points)
  moveMessage.value = `Line added with ${points.length} points`
}

function movePoint(lineId: string, index: number, point: Point): void {
  const line = grid.value?.lines.find((l) => l.id === lineId)
  if (!line) return
  gridStore.updateLine(lineId, { points: line.points.map((p, i) => (i === index ? point : p)) })
}

// A line removed by Undo is no longer selected.
watch(
  () => selectedLineId.value && !grid.value?.lines.some((l) => l.id === selectedLineId.value),
  (gone) => {
    if (gone) selectedLineId.value = undefined
  },
)

// Undo and Redo. In a text field, Ctrl+Z is the field's own undo.
const historyMessage = ref('')

let historyCount = 0

function undo(): void {
  const result = gridStore.undo()
  if (!result) return
  announce('Undone')
  if (result.resized) selection.value = []
}

function redo(): void {
  const result = gridStore.redo()
  if (!result) return
  announce('Redone')
  if (result.resized) selection.value = []
}

/** A changing count makes screen readers announce the same word again on a repeat press. */
function announce(word: string): void {
  historyCount++
  historyMessage.value = `${word} (${historyCount})`
}

defineShortcuts({ meta_z: undo, meta_shift_z: redo, meta_y: redo })

/** Keeps the same squares selected after a resize moves their labels. */
function moveSelection(edge: GridEdge, count: number, before: GridSize): void {
  selection.value = selection.value
    .map((label) => movedLabel(label, before, edge, count))
    .filter((label) => label !== undefined)
}

const saveStatus = computed(() => {
  switch (gridStore.saveState) {
    case 'saving':
    case 'waiting':
      return { icon: 'i-lucide-loader', text: 'Saving…' }
    case 'error':
      return { icon: 'i-lucide-circle-alert', text: 'Not saved' }
    default:
      return { icon: 'i-lucide-check', text: 'All changes saved' }
  }
})

// Save before leaving, and warn if the browser tab is closed with a save still waiting.
onBeforeRouteLeave(() => gridStore.flush())
function warnIfUnsaved(event: BeforeUnloadEvent): void {
  if (gridStore.hasUnsavedChanges) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', warnIfUnsaved))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnIfUnsaved))

useHead({ title: () => (grid.value ? `${grid.value.name} · Grid Explorer` : 'Grid Explorer') })
</script>
