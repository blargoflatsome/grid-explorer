<template>
  <figure>
    <div class="overflow-auto">
      <svg
        :viewBox="`0 0 ${width} ${height}`"
        :width="width"
        :height="height"
        role="img"
        :aria-label="`Map of ${grid.name}: ${grid.columns} columns by ${grid.rows} rows`"
        class="font-sans"
      >
        <!-- Column letters and row numbers -->
        <text
          v-for="(letter, c) in columnLetters"
          :key="`col-${letter}`"
          :x="GUTTER + c * SQUARE + SQUARE / 2"
          :y="GUTTER - 8"
          text-anchor="middle"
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
          class="fill-current text-sm"
        >
          {{ r }}
        </text>

        <g v-for="square in squares" :key="square.label">
          <title>{{ square.label }}: {{ square.biomeName }}</title>
          <rect
            :x="GUTTER + square.column * SQUARE"
            :y="GUTTER + square.row * SQUARE"
            :width="SQUARE"
            :height="SQUARE"
            :fill="square.fill"
            stroke="#1c1917"
            stroke-opacity="0.35"
          />
          <text
            :x="GUTTER + square.column * SQUARE + 5"
            :y="GUTTER + square.row * SQUARE + 16"
            :fill="square.textColor"
            class="text-xs"
          >
            {{ square.label }}
          </text>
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
import type { Grid } from '#shared/schemas/grid'
import type { Biome } from '#shared/schemas/library'
import { readableTextColor } from '../utils/color'

const props = defineProps<{ grid: Grid; biomeById: Map<string, Biome> }>()

/** Square size in px: room for the label, marker, a short title and tokens. Wide grids scroll. */
const SQUARE = 64
/** Space for the column letters and row numbers. */
const GUTTER = 32
const UNKNOWN_COLOR = '#d6d3d1'

const width = computed(() => GUTTER + props.grid.columns * SQUARE + 1)
const height = computed(() => GUTTER + props.grid.rows * SQUARE + 1)

const columnLetters = computed(() =>
  Array.from({ length: props.grid.columns }, (_, c) => columnLabel(c)),
)

const squares = computed(() => {
  const list = []
  for (let row = 0; row < props.grid.rows; row++) {
    for (let column = 0; column < props.grid.columns; column++) {
      const label = squareLabel(column, row)
      const biomeId = props.grid.squares[label]?.biomeId ?? props.grid.defaultBiomeId
      const biome = props.biomeById.get(biomeId)
      const fill = biome?.color ?? UNKNOWN_COLOR
      list.push({
        label,
        column,
        row,
        biomeId,
        biomeName: biome?.name ?? `Unknown biome (${biomeId})`,
        fill,
        textColor: readableTextColor(fill),
      })
    }
  }
  return list
})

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
