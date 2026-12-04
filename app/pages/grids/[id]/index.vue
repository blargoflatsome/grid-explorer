<template>
  <UContainer class="py-6">
    <ULink to="/" class="text-muted hover:text-default mb-4 inline-flex items-center gap-1">
      <UIcon name="i-lucide-arrow-left" aria-hidden="true" />
      All grids
    </ULink>

    <UAlert
      v-if="loadError"
      color="error"
      variant="subtle"
      title="This grid could not be opened"
      :description="loadError"
    />

    <template v-else-if="grid">
      <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-3xl font-semibold">{{ grid.name }}</h1>
          <p class="text-muted mt-1">
            {{ grid.columns }} × {{ grid.rows }} squares<span v-if="grid.label">
              · {{ grid.label }}</span
            >
          </p>
        </div>
        <p class="text-muted flex items-center gap-1 text-sm" role="status">
          <UIcon :name="saveStatus.icon" aria-hidden="true" />
          {{ saveStatus.text }}
        </p>
      </header>

      <UAlert
        v-if="gridStore.saveState === 'error'"
        color="error"
        variant="subtle"
        title="Your last change was not saved"
        :description="gridStore.saveError"
        :actions="[{ label: 'Try again', onClick: () => gridStore.save() }]"
        class="mb-6"
      />

      <div class="mb-4 flex flex-wrap items-center gap-3" role="toolbar" aria-label="Map tools">
        <div role="group" aria-label="Mode" class="flex">
          <UButton
            icon="i-lucide-pencil-ruler"
            :color="mode === 'edit' ? 'primary' : 'neutral'"
            :variant="mode === 'edit' ? 'solid' : 'outline'"
            :aria-pressed="mode === 'edit'"
            class="rounded-r-none"
            @click="mode = 'edit'"
          >
            Edit
          </UButton>
          <UButton
            icon="i-lucide-play"
            :color="mode === 'run' ? 'primary' : 'neutral'"
            :variant="mode === 'run' ? 'solid' : 'outline'"
            :aria-pressed="mode === 'run'"
            class="rounded-l-none"
            @click="mode = 'run'"
          >
            Run
          </UButton>
        </div>
        <div class="flex gap-1">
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
        </div>
        <TrackingSettings :settings="grid.tracking" :editable="mode === 'edit'" />
        <StartingSetup :start="grid.start" :editable="mode === 'edit'" @reset="onReset" />
        <LineLayers v-model="hiddenStyles" />
        <template v-if="mode === 'edit'">
          <ResizeControls :grid="grid" @resized="moveSelection" />
          <GridTables />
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
          <UFormField
            v-if="painting"
            label="Paint with"
            orientation="horizontal"
            class="items-center"
          >
            <USelect v-model="paintBiomeId" :items="biomeItems" class="w-48" />
          </UFormField>
        </template>
      </div>

      <SessionClock :clock="grid.clock" :editable="mode === 'edit'" @stepped="onStepped" />
      <ClockAlerts :reminders="stepReminders" />

      <TokenBar
        :selected-id="selectedTokenId"
        :target-square="selection[0] ?? 'A1'"
        @select="selectToken"
      />

      <p class="sr-only" role="status">{{ historyMessage }}</p>
      <p class="sr-only" role="status">{{ moveMessage }}</p>

      <div class="flex items-start gap-6">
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
          class="min-w-0 flex-1"
          @square-action="onSquareAction"
          @drop-token="moveTo"
          @select-token="selectToken"
          @paint="paint"
          @add-line="addLine"
          @move-point="movePoint"
          @delete-line="gridStore.removeLine"
        />

        <aside
          aria-label="Square details"
          class="border-default sticky top-4 max-h-[calc(100dvh-2rem)] w-96 shrink-0 overflow-y-auto rounded-lg border p-4"
        >
          <LinePanel
            v-if="drawing"
            v-model:tool="drawing"
            v-model:style-id="drawStyleId"
            v-model:selected-id="selectedLineId"
            @close="drawing = undefined"
          />
          <p v-else-if="painting" class="text-muted">
            Painting with {{ library.biomeById.get(paintBiomeId)?.name }}. Turn off Paint biomes to
            open squares again.
          </p>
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
            <RollHistory :rolls="grid.rolls" class="border-default mt-6 border-t pt-4" />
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
    </template>
  </UContainer>
</template>

<script setup lang="ts">
import { PARTY_TOKEN_ID } from '#shared/schemas/grid'
import { squareReminders } from '#shared/utils/square-content'
import { partyToken } from '#shared/utils/tokens'
import type { GridEdge, GridSize } from '#shared/utils/resize'
import type { Point } from '#shared/schemas/grid'
import GridMap from './components/GridMap.vue'
import GridTables from './components/GridTables.vue'
import LineLayers from './components/LineLayers.vue'
import LinePanel from './components/LinePanel.vue'
import BulkPanel from './components/BulkPanel.vue'
import ClockAlerts, { type StepReminders } from './components/ClockAlerts.vue'
import SessionClock from './components/SessionClock.vue'
import StartingSetup from './components/StartingSetup.vue'
import ResizeControls from './components/ResizeControls.vue'
import RollHistory from './components/RollHistory.vue'
import SquarePanel from './components/SquarePanel.vue'
import SquareRunPanel from './components/SquareRunPanel.vue'
import TokenBar from './components/TokenBar.vue'
import TrackingSettings from './components/TrackingSettings.vue'
import TokenPanel, { type TokenAction } from './components/TokenPanel.vue'
import { useTokens } from './composables/useTokens'
import { useSquareMenus } from './composables/useSquareMenus'
import { useEncounterTables } from './composables/useEncounterTables'

const route = useRoute()
const router = useRouter()
const gridStore = useGridStore()
const library = useLibraryStore()

const grid = computed(() => gridStore.grid)
const loadError = ref('')
const selection = ref<string[]>([])
const map = useTemplateRef('map')
const { biomeItems } = useSquareMenus()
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
  if (id !== PARTY_TOKEN_ID) return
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

function onStepped(delta: 1 | -1, left: number): void {
  const party = partyToken(grid.value?.tokens ?? [])
  stepReminders.value =
    delta > 0 && party
      ? {
          step: left,
          square: party.square,
          items: squareReminders(gridStore.square(party.square), 'clockStep', reminderNames),
        }
      : undefined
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
