<template>
  <figure class="mx-auto w-fit max-w-full">
    <p
      id="grid-map-help"
      class="text-muted mb-2 text-sm"
      :class="{ 'sr-only': !drawing && !painting && !tokenClicks }"
    >
      <template v-if="drawing === 'add'">
        Click to add points; double-click or press Enter to end the line, Escape to drop it. Points
        snap to square centres and edges; hold Alt to place them freely. With the keyboard, press
        Space to add the focused square's centre.
      </template>
      <template v-else-if="drawing === 'edit'">
        Click a line to select it, then drag its points (or click a point, then where it goes).
        Press Delete to remove the selected line.
      </template>
      <template v-else-if="painting">
        Click or drag across squares to paint them. With the keyboard, use the arrow keys and press
        Enter.
      </template>
      <template v-else-if="tokenClicks">
        Click a square, or use the arrow keys and press Enter, to use it for the open token. Drag
        any token to move it.
      </template>
      <template v-else-if="singleSelect">
        Click a square, or use the arrow keys and press Enter, to open it.
      </template>
      <template v-else>
        Click a square, or use the arrow keys and press Enter, to open it. To pick several,
        Shift-click, drag, or hold Shift with the arrow keys.
      </template>
    </p>
    <div class="overflow-auto">
      <svg
        :viewBox="`0 0 ${width} ${height}`"
        :width="width"
        :height="height"
        role="group"
        :aria-label="`Map of ${grid.name}: ${grid.columns} columns by ${grid.rows} rows`"
        aria-describedby="grid-map-help"
        tabindex="-1"
        class="font-sans outline-none select-none"
        :class="{ 'cursor-crosshair': drawing === 'add' }"
        @pointerdown="onPointerDown"
        @dblclick="onDoubleClick"
        @keydown.self="onDrawKey($event)"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
      >
        <!-- Column letters and row numbers -->
        <text
          v-for="(letter, c) in columnLetters"
          :key="`col-${letter}`"
          :x="GUTTER + c * SQUARE + SQUARE / 2"
          :y="GUTTER - 10"
          text-anchor="middle"
          aria-hidden="true"
          class="fill-current text-sm"
        >
          {{ letter }}
        </text>
        <text
          v-for="r in grid.rows"
          :key="`row-${r}`"
          :x="GUTTER - 8"
          :y="GUTTER + (r - 1) * SQUARE + SQUARE / 2 + 5"
          text-anchor="end"
          aria-hidden="true"
          class="fill-current text-sm"
        >
          {{ r }}
        </text>

        <g
          v-for="square in squares"
          :key="square.label"
          :ref="(el) => setSquareRef(square.label, el)"
          role="button"
          :tabindex="square.label === active ? 0 : -1"
          :aria-label="square.ariaLabel"
          :aria-pressed="selectedSet.has(square.label)"
          class="group outline-none"
          :class="painting || drawing ? 'cursor-crosshair' : 'cursor-pointer'"
          @focus="active = square.label"
          @keydown="onKeydown($event, square)"
        >
          <rect
            :x="square.x"
            :y="square.y"
            :width="SQUARE"
            :height="SQUARE"
            :fill="square.fill"
            stroke="#1c1917"
            stroke-opacity="0.35"
          />
          <text :x="square.x + 5" :y="square.y + 16" :fill="square.textColor" class="text-xs">
            {{ square.label }}
          </text>
          <text
            v-if="square.markerSymbol"
            :x="square.x + SQUARE - 6"
            :y="square.y + 17"
            text-anchor="end"
            :fill="square.textColor"
            class="text-base font-bold"
          >
            {{ square.markerSymbol }}
          </text>
          <text
            v-if="square.shortTitle"
            :x="square.x + 5"
            :y="square.y + SQUARE - 8"
            :fill="square.textColor"
            class="text-[11px]"
          >
            {{ square.shortTitle }}
          </text>
          <circle
            v-if="square.hasNotes"
            :cx="square.x + SQUARE - 8"
            :cy="square.y + SQUARE - 11"
            r="3.5"
            :fill="square.textColor"
          />

          <!-- Selected square: a thick double border, so it shows on any biome color. -->
          <template v-if="selectedSet.has(square.label)">
            <rect
              :x="square.x + 2"
              :y="square.y + 2"
              :width="SQUARE - 4"
              :height="SQUARE - 4"
              fill="none"
              stroke="#1c1917"
              stroke-width="4"
            />
            <rect
              :x="square.x + 4"
              :y="square.y + 4"
              :width="SQUARE - 8"
              :height="SQUARE - 8"
              fill="none"
              stroke="#ffffff"
              stroke-width="2"
            />
          </template>

          <!-- Keyboard focus: a dashed ring outside the square. -->
          <rect
            :x="square.x - 1"
            :y="square.y - 1"
            :width="SQUARE + 2"
            :height="SQUARE + 2"
            fill="none"
            stroke="var(--ui-text-highlighted)"
            stroke-width="3"
            stroke-dasharray="6 3"
            class="invisible group-focus-visible:visible"
          />
        </g>
        <!-- Lines: roads, rivers and paths. -->
        <g aria-hidden="true">
          <g v-for="line in shownLines" :key="line.id">
            <path
              v-if="line.id === selectedLineId"
              :d="line.d"
              fill="none"
              stroke="#ffffff"
              stroke-opacity="0.85"
              :stroke-width="line.width + 6"
              stroke-linecap="round"
              stroke-linejoin="round"
              pointer-events="none"
            />
            <path
              :id="`line-path-${line.id}`"
              :d="line.d"
              fill="none"
              :stroke="line.color"
              :stroke-width="line.width"
              :stroke-dasharray="line.dash"
              stroke-linecap="round"
              stroke-linejoin="round"
              pointer-events="none"
            />
            <text
              v-if="line.label"
              dy="-5"
              :fill="line.color"
              stroke="#ffffff"
              stroke-width="3"
              paint-order="stroke"
              class="text-[11px] font-semibold"
              pointer-events="none"
            >
              <textPath :href="`#line-path-${line.id}`" startOffset="50%" text-anchor="middle">
                {{ line.label }}
              </textPath>
            </text>
            <path
              v-if="drawing === 'edit'"
              :d="line.d"
              :data-line-id="line.id"
              fill="none"
              stroke="transparent"
              stroke-width="14"
              pointer-events="stroke"
              class="cursor-pointer"
            />
          </g>
          <template v-if="drawing === 'edit'">
            <circle
              v-for="handle in handles"
              :key="handle.index"
              :data-line-point="handle.index"
              :cx="handle.x"
              :cy="handle.y"
              r="6"
              :fill="handle.picked ? '#1c1917' : '#ffffff'"
              stroke="#1c1917"
              stroke-width="2"
              class="cursor-move"
            />
          </template>
          <template v-if="draftLine">
            <path
              :d="draftLine.d"
              fill="none"
              :stroke="draftLine.color"
              :stroke-width="draftLine.width"
              :stroke-dasharray="draftLine.dash"
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity="0.8"
              pointer-events="none"
            />
            <circle
              v-for="(p, i) in draftLine.points"
              :key="i"
              :cx="p.x"
              :cy="p.y"
              r="4"
              fill="#ffffff"
              stroke="#1c1917"
              stroke-width="1.5"
              pointer-events="none"
            />
          </template>
        </g>

        <!-- Trails: a footpath from the oldest square to the token, in the token's color over a
        dark line, so it shows on any biome. Each square on it gets a footprint dot. -->
        <g aria-hidden="true" pointer-events="none">
          <template v-for="trail in trailPaths" :key="trail.key">
            <polyline
              :points="trail.points"
              fill="none"
              stroke="#1c1917"
              stroke-opacity="0.7"
              stroke-width="5"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-dasharray="1 7"
            />
            <polyline
              :points="trail.points"
              fill="none"
              :stroke="trail.color"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-dasharray="1 7"
            />
            <circle
              v-for="dot in trail.dots"
              :key="dot.key"
              :cx="dot.cx"
              :cy="dot.cy"
              r="3.5"
              :fill="trail.color"
              stroke="#1c1917"
              stroke-width="1.5"
            />
          </template>

          <!-- Planned moves: a faint copy of the token on the square it moves to next. -->
          <g v-for="mark in plannedMarks" :key="mark.key" opacity="0.55">
            <circle
              :cx="mark.cx"
              :cy="mark.cy"
              :r="TOKEN_RADIUS"
              :fill="mark.color"
              stroke="#1c1917"
              stroke-width="1.5"
              stroke-dasharray="3 2"
            />
            <MonsterIcon
              v-if="mark.icon"
              :id="mark.icon"
              :size="13"
              :x="mark.cx - 6.5"
              :y="mark.cy - 6.5"
              :style="{ color: mark.textColor }"
            />
            <text
              v-else
              :x="mark.cx"
              :y="mark.cy + 3.5"
              text-anchor="middle"
              :fill="mark.textColor"
              class="text-[9px] font-bold"
            >
              {{ mark.letters }}
            </text>
          </g>
        </g>

        <!-- Tokens. Drag one to move it; click one to open it. -->
        <g
          v-for="mark in tokenMarks"
          :key="mark.key"
          :data-token-id="mark.id"
          aria-hidden="true"
          :class="painting ? '' : 'cursor-grab'"
        >
          <circle
            v-if="mark.selected"
            :cx="mark.cx"
            :cy="mark.cy"
            :r="TOKEN_RADIUS + 3"
            fill="none"
            stroke="#ffffff"
            stroke-width="2.5"
          />
          <circle
            :cx="mark.cx"
            :cy="mark.cy"
            :r="TOKEN_RADIUS"
            :fill="mark.color"
            stroke="#1c1917"
            :stroke-width="mark.selected ? 2.5 : 1.5"
          />
          <template v-if="mark.icon">
            <MonsterIcon
              :id="mark.icon"
              :size="13"
              :x="mark.cx - 6.5"
              :y="mark.cy - 6.5"
              :style="{ color: mark.textColor }"
            />
            <!-- The copy number, so W1 and W2 can be told apart. -->
            <circle
              v-if="mark.number"
              :cx="mark.cx + 8"
              :cy="mark.cy + 7"
              r="5"
              fill="#ffffff"
              stroke="#1c1917"
              stroke-width="1"
            />
            <text
              v-if="mark.number"
              :x="mark.cx + 8"
              :y="mark.cy + 9.5"
              text-anchor="middle"
              fill="#1c1917"
              class="text-[7px] font-bold"
            >
              {{ mark.number }}
            </text>
          </template>
          <text
            v-else
            :x="mark.cx"
            :y="mark.cy + 3.5"
            text-anchor="middle"
            :fill="mark.textColor"
            class="text-[9px] font-bold"
          >
            {{ mark.letters }}
          </text>
        </g>

        <!-- Where a dragged token will land. -->
        <rect
          v-if="dropSquare"
          :x="dropSquare.x + 1"
          :y="dropSquare.y + 1"
          :width="SQUARE - 2"
          :height="SQUARE - 2"
          fill="none"
          stroke="#ffffff"
          stroke-width="3"
          aria-hidden="true"
          pointer-events="none"
        />
      </svg>
    </div>

    <figcaption class="mt-4">
      <h2 class="mb-2 text-lg font-semibold">Biomes on this grid</h2>
      <ul class="flex flex-wrap gap-2">
        <li v-for="biome in biomesUsed" :key="biome.id">
          <UBadge color="neutral" variant="outline" size="lg">
            <span
              class="inline-block size-3 rounded-sm"
              :style="{ backgroundColor: biome.color }"
              aria-hidden="true"
            />
            {{ biome.name }} ({{ biome.count }})
          </UBadge>
        </li>
      </ul>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { Grid, Line, Point } from '#shared/schemas/grid'
import { samePoint, snapPoint, squareCentre, squaresCrossed } from '#shared/utils/lines'
import { countUnits } from '#shared/utils/clock'
import type { ShownToken } from '../composables/useTokens'
import type { Biome, LineStyle } from '#shared/schemas/library'
import { MARKERS } from '#shared/utils/markers'
import { readableTextColor } from '../utils/color'
import { shorten } from '../utils/text'

const props = defineProps<{
  grid: Grid
  biomeById: Map<string, Biome>
  /** Paint mode: clicks and drags paint squares instead of selecting them. */
  painting?: boolean
  /** Run mode: one square at a time, no Shift or drag selection. */
  singleSelect?: boolean
  tokens: ShownToken[]
  selectedTokenId?: string
  /** A token is open: a square click or Enter is for it (move, plan or trail), not selection. */
  tokenClicks?: boolean
  lineStyleById: Map<string, LineStyle>
  /** Line styles whose lines are hidden. */
  hiddenStyles: string[]
  /** The draw tool: adding a line, or selecting and editing lines. */
  drawing?: 'add' | 'edit'
  /** The style new lines are drawn in. */
  drawStyleId?: string
}>()
/** `stroke` counts paint strokes, so one stroke is undone in one step. */
const emit = defineEmits<{
  paint: [label: string, stroke: number]
  /** A square was clicked or picked with Enter while a token is open. */
  squareAction: [label: string]
  /** A token was dragged onto a square. */
  dropToken: [id: string, label: string]
  /** A token was clicked. */
  selectToken: [id: string]
  addLine: [points: Point[]]
  movePoint: [lineId: string, index: number, point: Point]
  deleteLine: [id: string]
}>()
let stroke = 0

/** The selected squares. One opens its panel; several open the bulk panel. */
const selection = defineModel<string[]>('selection', { required: true })
const selectedSet = computed(() => new Set(selection.value))
/** The line selected with the draw tool's Edit option. */
const selectedLineId = defineModel<string>('selectedLineId')

/** Square size in px: room for the label, marker, a short title and tokens. Wide grids scroll. */
const SQUARE = 64
/** Space for the column letters and row numbers. */
const GUTTER = 32
/** Characters of the title that fit on a square. */
const TITLE_LENGTH = 8
const UNKNOWN_COLOR = '#d6d3d1'
const TOKEN_RADIUS = 9
/** Tokens drawn side by side on one square; more show as "+n". */
const TOKEN_SLOTS = 3

/** Visible tokens on each square, in list order. */
const tokensBySquare = computed(() => {
  const map = new Map<string, ShownToken[]>()
  for (const t of props.tokens) {
    map.set(t.token.square, [...(map.get(t.token.square) ?? []), t])
  }
  return map
})

/** Trail steps of visible tokens on each square, with their age. */
const trailsBySquare = computed(() => {
  const map = new Map<string, { name: string; color: string; age: string }[]>()
  for (const t of props.tokens) {
    for (const step of t.token.trail) {
      const age = countUnits(props.grid.clock.current - step.step, props.grid.clock.unit)
      map.set(step.square, [
        ...(map.get(step.square) ?? []),
        { name: t.name, color: t.color, age: `${age} old` },
      ])
    }
  }
  return map
})

/** The centre of a token slot on a square. */
function slotCentre(label: string, slot: number): { cx: number; cy: number } | undefined {
  const square = parseSquareLabel(label)
  if (!square) return undefined
  return {
    cx: GUTTER + square.column * SQUARE + 12 + slot * 20,
    cy: GUTTER + square.row * SQUARE + 36,
  }
}

/** Room past the right and bottom edges, so lines can run off the grid there too. */
const EDGE = 16
const width = computed(() => GUTTER + props.grid.columns * SQUARE + EDGE)
const height = computed(() => GUTTER + props.grid.rows * SQUARE + EDGE)

const columnLetters = computed(() =>
  Array.from({ length: props.grid.columns }, (_, c) => columnLabel(c)),
)

interface MapSquare {
  label: string
  column: number
  row: number
  x: number
  y: number
  biomeId: string
  fill: string
  textColor: string
  markerSymbol?: string
  shortTitle?: string
  hasNotes: boolean
  ariaLabel: string
}

const squares = computed(() => {
  const list: MapSquare[] = []
  for (let row = 0; row < props.grid.rows; row++) {
    for (let column = 0; column < props.grid.columns; column++) {
      const label = squareLabel(column, row)
      const stored = props.grid.squares[label]
      const biomeId = stored?.biomeId ?? props.grid.defaultBiomeId
      const biome = props.biomeById.get(biomeId)
      const fill = biome?.color ?? UNKNOWN_COLOR
      const marker = stored?.marker ? MARKERS[stored.marker] : undefined
      const title = stored?.title?.trim()
      const hasNotes = Boolean(stored?.notes?.trim())
      const biomeName = biome?.name ?? `Unknown biome (${biomeId})`
      list.push({
        label,
        column,
        row,
        x: GUTTER + column * SQUARE,
        y: GUTTER + row * SQUARE,
        biomeId,
        fill,
        textColor: readableTextColor(fill),
        markerSymbol: marker?.symbol,
        shortTitle: title ? shorten(title, TITLE_LENGTH) : undefined,
        hasNotes,
        ariaLabel: [
          label,
          title,
          biomeName,
          marker?.label,
          hasNotes ? 'has notes' : undefined,
          ...(tokensBySquare.value.get(label) ?? []).map((t) => `${t.name} here`),
          ...(trailsBySquare.value.get(label) ?? []).map((t) => `trail of ${t.name}, ${t.age}`),
          ...(linesBySquare.value.get(label) ?? []).map((name) => `${name} crosses`),
        ]
          .filter(Boolean)
          .join(', '),
      })
    }
  }
  return list
})

interface TokenMark {
  key: string
  /** Missing on the "+n" mark for tokens that don't fit. */
  id?: string
  cx: number
  cy: number
  color: string
  textColor: string
  letters: string
  icon?: string
  number?: number
  selected: boolean
}

const tokenMarks = computed(() => {
  const marks: TokenMark[] = []
  for (const [label, list] of tokensBySquare.value) {
    const overflow = list.length > TOKEN_SLOTS
    const fitting = overflow ? list.slice(0, TOKEN_SLOTS - 1) : list
    fitting.forEach((t, slot) => {
      const centre = slotCentre(label, slot)
      if (!centre) return
      marks.push({
        key: t.token.id,
        id: t.token.id,
        ...centre,
        color: t.color,
        textColor: t.textColor,
        letters: t.letters,
        icon: t.icon,
        number: t.token.number,
        selected: t.token.id === props.selectedTokenId,
      })
    })
    const centre = overflow ? slotCentre(label, TOKEN_SLOTS - 1) : undefined
    if (centre) {
      marks.push({
        key: `more-${label}`,
        ...centre,
        color: '#f5f5f4',
        textColor: '#1c1917',
        letters: `+${list.length - fitting.length}`,
        selected: false,
      })
    }
  }
  return marks
})

/** A trail's path: through each trail square's centre, oldest first, then to the token. */
const trailPaths = computed(() =>
  props.tokens.flatMap((t, index) => {
    if (!t.token.trail.length) return []
    // Trails through the same squares sit a little apart so each one shows.
    const shift = ((index % 3) - 1) * 4
    const centre = (label: string) => {
      const square = parseSquareLabel(label)
      return square
        ? {
            cx: GUTTER + square.column * SQUARE + SQUARE / 2 + shift,
            cy: GUTTER + square.row * SQUARE + SQUARE / 2 + shift,
          }
        : undefined
    }
    const dots = t.token.trail.flatMap((step, i) => {
      const c = centre(step.square)
      return c ? [{ key: `${step.square}-${i}`, ...c }] : []
    })
    const end = centre(t.token.square)
    const points = [...dots, ...(end ? [end] : [])].map((p) => `${p.cx},${p.cy}`).join(' ')
    return [{ key: t.token.id, color: t.color, points, dots }]
  }),
)

const plannedMarks = computed(() =>
  props.tokens.flatMap((t) => {
    const to = t.token.plannedMove
    if (!to) return []
    const slot = Math.min(tokensBySquare.value.get(to)?.length ?? 0, TOKEN_SLOTS - 1)
    const centre = slotCentre(to, slot)
    if (!centre) return []
    return [{ key: `plan-${t.token.id}`, ...centre, ...t }]
  }),
)

/** The square a dragged token is over. */
const dropTarget = ref<string>()
const dropSquare = computed(() => {
  const square = dropTarget.value ? parseSquareLabel(dropTarget.value) : undefined
  return square
    ? { x: GUTTER + square.column * SQUARE, y: GUTTER + square.row * SQUARE }
    : undefined
})

/** The square that takes Tab focus: the last one picked, else A1. */
const active = ref(selection.value[0] ?? 'A1')
watch(selection, (labels) => {
  if (labels.length === 1) active.value = labels[0]!
})
// After a resize the square may be gone: fall back to A1 so the map still takes Tab focus.
watch(
  () => [props.grid.columns, props.grid.rows],
  ([columns, rows]) => {
    const square = parseSquareLabel(active.value)
    if (!square || square.column >= columns! || square.row >= rows!) active.value = 'A1'
  },
)

const squareEls = new Map<string, SVGGElement>()
function setSquareRef(label: string, el: Element | ComponentPublicInstance | null): void {
  if (el instanceof SVGGElement) squareEls.set(label, el)
  else squareEls.delete(label)
}

/** Moves keyboard focus to a square. Used by the page to return focus after the panel closes. */
function focusSquare(label: string): void {
  active.value = label
  squareEls.get(label)?.focus()
}
defineExpose({ focusSquare })

/** Adds a square to the selection, or takes it out if it is already in. */
function toggle(label: string): void {
  selection.value = selectedSet.value.has(label)
    ? selection.value.filter((l) => l !== label)
    : [...selection.value, label]
}

/** Adds squares to a selection without doubling any. */
const union = (base: string[], more: string[]) => [...new Set([...base, ...more])]

// Mouse: a click picks one square, Shift-click adds or removes one, a drag picks a rectangle
// (added to the selection when Shift is held). In paint mode every square touched is painted.
const dragging = ref<{
  anchor: string
  last: string
  moved: boolean
  base: string[]
  /** Where the pointer last was, so a fast paint stroke can fill the squares in between. */
  x: number
  y: number
  /** A token being dragged. */
  tokenId?: string
}>()

function labelAt(event: PointerEvent, x = event.clientX, y = event.clientY): string | undefined {
  const box = (event.currentTarget as SVGSVGElement).getBoundingClientRect()
  const column = Math.floor((x - box.left - GUTTER) / SQUARE)
  const row = Math.floor((y - box.top - GUTTER) / SQUARE)
  if (column < 0 || row < 0 || column >= props.grid.columns || row >= props.grid.rows) {
    return undefined
  }
  return squareLabel(column, row)
}

function onPointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  if (props.drawing) return onDrawPointerDown(event)
  const label = labelAt(event)
  if (!label) return
  ;(event.currentTarget as SVGSVGElement).setPointerCapture(event.pointerId)
  const tokenId = props.painting
    ? undefined
    : ((event.target as Element).closest('[data-token-id]')?.getAttribute('data-token-id') ??
      undefined)
  active.value = label
  dragging.value = {
    anchor: label,
    last: label,
    moved: false,
    base: event.shiftKey && !props.singleSelect ? selection.value : [],
    x: event.clientX,
    y: event.clientY,
    tokenId,
  }
  if (tokenId) return
  if (props.painting) emit('paint', label, ++stroke)
}

function onPointerMove(event: PointerEvent): void {
  if (props.drawing) return onDrawPointerMove(event)
  const drag = dragging.value
  if (!drag) return
  if (props.painting) {
    // Pointer moves arrive in jumps, so check points every quarter square along the stroke.
    const steps = Math.ceil(
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y) / (SQUARE / 4),
    )
    for (let i = 1; i <= steps; i++) {
      const label = labelAt(
        event,
        drag.x + ((event.clientX - drag.x) * i) / steps,
        drag.y + ((event.clientY - drag.y) * i) / steps,
      )
      if (!label || label === drag.last) continue
      drag.last = label
      drag.moved = true
      emit('paint', label, stroke)
    }
    drag.x = event.clientX
    drag.y = event.clientY
    return
  }
  if (drag.tokenId) {
    const over = labelAt(event)
    drag.moved ||= over !== drag.anchor
    dropTarget.value = over !== drag.anchor ? over : undefined
    return
  }
  if (props.singleSelect || props.tokenClicks) return
  const label = labelAt(event)
  if (!label || label === drag.last) return
  drag.last = label
  drag.moved = true
  selection.value = union(drag.base, squaresBetween(drag.anchor, label))
}

function onPointerCancel(): void {
  pointDrag.value = undefined
  dragging.value = undefined
  dropTarget.value = undefined
}

function onPointerUp(event: PointerEvent): void {
  if (props.drawing) return onDrawPointerUp()
  const drag = dragging.value
  dragging.value = undefined
  dropTarget.value = undefined
  if (drag?.tokenId) {
    const over = labelAt(event)
    if (!drag.moved) emit('selectToken', drag.tokenId)
    else if (over && over !== drag.anchor) emit('dropToken', drag.tokenId, over)
    return
  }
  if (!drag || props.painting || drag.moved) return
  if (props.tokenClicks) {
    emit('squareAction', drag.anchor)
    return
  }
  if (event.shiftKey && !props.singleSelect) toggle(drag.anchor)
  else selection.value = [drag.anchor]
}

// Keyboard: arrows move, Enter picks (or paints), Shift+Enter adds or removes one,
// Shift+arrows pick a rectangle from where Shift was first held, Escape clears the selection.
let keyboardAnchor: string | undefined

const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

function onKeydown(event: KeyboardEvent, square: MapSquare): void {
  if (onDrawKey(event, square)) {
    // The svg's own handler is only for when it has focus itself.
    event.stopPropagation()
    return
  }
  if (props.drawing && (event.key === 'Enter' || event.key === ' ')) return
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (props.painting) emit('paint', square.label, ++stroke)
    else if (props.tokenClicks) emit('squareAction', square.label)
    else if (event.shiftKey && !props.singleSelect) toggle(square.label)
    else selection.value = [square.label]
    keyboardAnchor = square.label
    return
  }
  if (event.key === 'Escape' && selection.value.length) {
    event.preventDefault()
    selection.value = []
    return
  }
  const step = ARROWS[event.key]
  if (!step) return
  event.preventDefault()
  const column = Math.min(Math.max(square.column + step[0], 0), props.grid.columns - 1)
  const row = Math.min(Math.max(square.row + step[1], 0), props.grid.rows - 1)
  const next = squareLabel(column, row)
  focusSquare(next)
  if (event.shiftKey && !props.painting && !props.singleSelect && !props.tokenClicks) {
    keyboardAnchor ??= square.label
    selection.value = squaresBetween(keyboardAnchor, next)
  } else {
    keyboardAnchor = undefined
  }
}

// Lines. Points are in square units; the map draws them in px.

const toPx = (p: Point) => ({ x: GUTTER + p.x * SQUARE, y: GUTTER + p.y * SQUARE })
const pathData = (points: readonly Point[]) =>
  points.map((p, i) => `${i ? 'L' : 'M'}${toPx(p).x} ${toPx(p).y}`).join(' ')

/** A point being dragged, or picked to move with the next click. */
const pointDrag = ref<{ index: number; point: Point; moved: boolean }>()
const pickedPoint = ref<number>()

/** A line's points, with a point being dragged in its new place. */
function livePoints(line: Line): Point[] {
  const drag = pointDrag.value
  if (!drag || line.id !== selectedLineId.value) return line.points
  return line.points.map((p, i) => (i === drag.index ? drag.point : p))
}

const visibleLines = computed(() =>
  props.grid.lines.filter((l) => !props.hiddenStyles.includes(l.styleId)),
)

const shownLines = computed(() =>
  visibleLines.value.map((line) => {
    const style = props.lineStyleById.get(line.styleId)
    return { id: line.id, d: pathData(livePoints(line)), label: style?.label, ...strokeLook(style) }
  }),
)

/** Names of the visible lines crossing each square, for its screen-reader label. */
const linesBySquare = computed(() => {
  const map = new Map<string, string[]>()
  for (const line of visibleLines.value) {
    const name = props.lineStyleById.get(line.styleId)?.name ?? 'A line'
    for (const label of squaresCrossed(line.points, props.grid)) {
      const names = map.get(label) ?? []
      if (!names.includes(name)) map.set(label, [...names, name])
    }
  }
  return map
})

const handles = computed(() => {
  const line = props.grid.lines.find((l) => l.id === selectedLineId.value)
  if (!line) return []
  return livePoints(line).map((p, index) => ({
    index,
    ...toPx(p),
    picked: pickedPoint.value === index,
  }))
})

// Adding a line: each click adds a point; double-click or Enter ends it.
const draft = ref<Point[]>([])
const hover = ref<Point>()

const draftLine = computed(() => {
  if (!draft.value.length) return undefined
  const points = hover.value ? [...draft.value, hover.value] : draft.value
  return {
    d: pathData(points),
    points: draft.value.map(toPx),
    ...strokeLook(props.drawStyleId ? props.lineStyleById.get(props.drawStyleId) : undefined),
  }
})

function finishDraft(): void {
  if (draft.value.length >= 2) emit('addLine', draft.value)
  draft.value = []
  hover.value = undefined
}

function addDraftPoint(point: Point): void {
  if (!samePoint(draft.value.at(-1), point)) draft.value = [...draft.value, point]
}

// Turning the tool off or picking another style keeps a line in progress.
watch(
  () => [props.drawing, props.drawStyleId],
  () => finishDraft(),
)
watch(
  () => props.drawing,
  (drawing) => {
    if (drawing !== 'edit') {
      selectedLineId.value = undefined
      pickedPoint.value = undefined
    }
  },
)
watch(selectedLineId, () => {
  pickedPoint.value = undefined
})

/** The grid point under the pointer, kept within the map's margins. */
function pointAt(event: MouseEvent, svg: Element): Point {
  const box = svg.getBoundingClientRect()
  const clamp = (n: number, max: number) => Math.min(Math.max(n, -GUTTER / SQUARE), max)
  return {
    x: clamp((event.clientX - box.left - GUTTER) / SQUARE, props.grid.columns + EDGE / SQUARE),
    y: clamp((event.clientY - box.top - GUTTER) / SQUARE, props.grid.rows + EDGE / SQUARE),
  }
}

function onDrawPointerDown(event: PointerEvent): void {
  const svg = event.currentTarget as SVGSVGElement
  const point = snapPoint(pointAt(event, svg), event.altKey)
  if (props.drawing === 'add') {
    addDraftPoint(point)
    return
  }
  const target = event.target as Element
  const handle = target.closest('[data-line-point]')?.getAttribute('data-line-point')
  if (handle != null) {
    svg.setPointerCapture(event.pointerId)
    pointDrag.value = { index: Number(handle), point, moved: false }
    return
  }
  if (pickedPoint.value !== undefined && selectedLineId.value) {
    emit('movePoint', selectedLineId.value, pickedPoint.value, point)
    pickedPoint.value = undefined
    return
  }
  selectedLineId.value = target.closest('[data-line-id]')?.getAttribute('data-line-id') ?? undefined
}

function onDrawPointerMove(event: PointerEvent): void {
  const point = snapPoint(pointAt(event, event.currentTarget as Element), event.altKey)
  if (props.drawing === 'add') {
    hover.value = draft.value.length ? point : undefined
  } else if (pointDrag.value && !samePoint(pointDrag.value.point, point)) {
    pointDrag.value = { ...pointDrag.value, point, moved: true }
  }
}

function onDrawPointerUp(): void {
  const drag = pointDrag.value
  pointDrag.value = undefined
  if (!drag || !selectedLineId.value) return
  if (drag.moved) emit('movePoint', selectedLineId.value, drag.index, drag.point)
  else pickedPoint.value = pickedPoint.value === drag.index ? undefined : drag.index
}

function onDoubleClick(): void {
  if (props.drawing === 'add') finishDraft()
}

/** Keys for the draw tool. Returns true when the key was used. */
function onDrawKey(event: KeyboardEvent, square?: MapSquare): boolean {
  if (!props.drawing) return false
  const key = event.key
  let used = true
  if (props.drawing === 'add') {
    if (key === 'Enter') finishDraft()
    else if (key === ' ' && square) addDraftPoint(squareCentre(square.column, square.row))
    else if (key === 'Escape') draft.value = []
    else if (key === 'Backspace' && draft.value.length) draft.value = draft.value.slice(0, -1)
    else used = false
  } else if ((key === 'Delete' || key === 'Backspace') && selectedLineId.value) {
    emit('deleteLine', selectedLineId.value)
    selectedLineId.value = undefined
  } else if (key === 'Escape' && selectedLineId.value) {
    selectedLineId.value = undefined
  } else {
    used = false
  }
  if (used) event.preventDefault()
  return used
}

const biomesUsed = computed(() => {
  const counts = new Map<string, number>()
  for (const s of squares.value) counts.set(s.biomeId, (counts.get(s.biomeId) ?? 0) + 1)
  return [...counts].map(([id, count]) => {
    const biome = props.biomeById.get(id)
    return {
      id,
      count,
      name: biome?.name ?? `Unknown biome (${id})`,
      color: biome?.color ?? UNKNOWN_COLOR,
    }
  })
})
</script>
