<template>
  <figure>
    <p id="grid-map-help" class="text-muted mb-2 text-sm">
      Click a square, or use the arrow keys and press Enter, to open it.
    </p>
    <div class="overflow-auto">
      <svg
        :viewBox="`0 0 ${width} ${height}`"
        :width="width"
        :height="height"
        role="group"
        :aria-label="`Map of ${grid.name}: ${grid.columns} columns by ${grid.rows} rows`"
        aria-describedby="grid-map-help"
        class="font-sans"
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
          :aria-current="square.label === selected ? 'true' : undefined"
          class="group cursor-pointer outline-none"
          @click="choose(square.label)"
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
          <template v-if="square.label === selected">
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
import type { Biome } from '#shared/schemas/library'
import { MARKERS } from '#shared/utils/markers'
import { readableTextColor } from '../utils/color'
import { shorten } from '../utils/text'

const props = defineProps<{ grid: Grid; biomeById: Map<string, Biome> }>()

/** The square whose panel is open. */
const selected = defineModel<string>('selected')

/** Square size in px: room for the label, marker, a short title and tokens. Wide grids scroll. */
const SQUARE = 64
/** Space for the column letters and row numbers. */
const GUTTER = 32
/** Characters of the title that fit on a square. */
const TITLE_LENGTH = 8
const UNKNOWN_COLOR = '#d6d3d1'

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
        ariaLabel: [label, title, biomeName, marker?.label, hasNotes ? 'has notes' : undefined]
          .filter(Boolean)
          .join(', '),
      })
    }
  }
  return list
})

/** The square that takes Tab focus: the selected one, else A1. */
const active = ref(selected.value ?? 'A1')
watch(selected, (label) => {
  if (label) active.value = label
})

const squareEls = new Map<string, SVGGElement>()
function setSquareRef(label: string, el: Element | ComponentPublicInstance | null): void {
  if (el instanceof SVGGElement) squareEls.set(label, el)
  else squareEls.delete(label)
}

function choose(label: string): void {
  active.value = label
  selected.value = label
}

/** Moves keyboard focus to a square. Used by the page to return focus after the panel closes. */
function focusSquare(label: string): void {
  active.value = label
  squareEls.get(label)?.focus()
}
defineExpose({ focusSquare })

const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

function onKeydown(event: KeyboardEvent, square: MapSquare): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    choose(square.label)
    return
  }
  const step = ARROWS[event.key]
  if (!step) return
  event.preventDefault()
  const column = Math.min(Math.max(square.column + step[0], 0), props.grid.columns - 1)
  const row = Math.min(Math.max(square.row + step[1], 0), props.grid.rows - 1)
  focusSquare(squareLabel(column, row))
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
