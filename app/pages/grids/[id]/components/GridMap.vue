<template>
  <figure>
    <p id="grid-map-help" class="text-muted mb-2 text-sm">
      <template v-if="painting">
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
        class="font-sans select-none"
        @pointerdown="onPointerDown"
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
          :class="painting ? 'cursor-crosshair' : 'cursor-pointer'"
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
        <!-- Trails: a dashed outline in the token's color over a dark one, so it shows on any biome. -->
        <g aria-hidden="true" pointer-events="none">
          <template v-for="mark in trailMarks" :key="mark.key">
            <rect
              :x="mark.x + mark.inset"
              :y="mark.y + mark.inset"
              :width="SQUARE - mark.inset * 2"
              :height="SQUARE - mark.inset * 2"
              fill="none"
              stroke="#1c1917"
              stroke-opacity="0.7"
              stroke-width="4.5"
            />
            <rect
              :x="mark.x + mark.inset"
              :y="mark.y + mark.inset"
              :width="SQUARE - mark.inset * 2"
              :height="SQUARE - mark.inset * 2"
              fill="none"
              :stroke="mark.color"
              stroke-width="2.5"
              stroke-dasharray="6 3"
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
            <text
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
          <text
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
import type { Grid } from '#shared/schemas/grid'
import { countUnits } from '#shared/utils/clock'
import type { ShownToken } from '../composables/useTokens'
import type { Biome } from '#shared/schemas/library'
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
}>()
let stroke = 0

/** The selected squares. One opens its panel; several open the bulk panel. */
const selection = defineModel<string[]>('selection', { required: true })
const selectedSet = computed(() => new Set(selection.value))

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
    if (t.token.hidden) continue
    map.set(t.token.square, [...(map.get(t.token.square) ?? []), t])
  }
  return map
})

/** Trail steps of visible tokens on each square, with their age. */
const trailsBySquare = computed(() => {
  const map = new Map<string, { name: string; color: string; age: string }[]>()
  for (const t of props.tokens) {
    if (t.token.hidden) continue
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

const width = computed(() => GUTTER + props.grid.columns * SQUARE + 1)
const height = computed(() => GUTTER + props.grid.rows * SQUARE + 1)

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

const trailMarks = computed(() =>
  [...trailsBySquare.value].flatMap(([label, steps]) => {
    const square = parseSquareLabel(label)
    if (!square) return []
    // Several trails on one square nest inside each other.
    return steps.slice(0, 3).map((step, i) => ({
      key: `${label}-${i}`,
      x: GUTTER + square.column * SQUARE,
      y: GUTTER + square.row * SQUARE,
      inset: 5 + i * 5,
      color: step.color,
    }))
  }),
)

const plannedMarks = computed(() =>
  props.tokens.flatMap((t) => {
    const to = t.token.plannedMove
    if (!to || t.token.hidden) return []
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
  dragging.value = undefined
  dropTarget.value = undefined
}

function onPointerUp(event: PointerEvent): void {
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
