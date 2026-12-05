<template>
  <svg
    v-if="icon"
    :x="x"
    :y="y"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-for="d in icon.paths" :key="d" :d="d" />
  </svg>
</template>

<script setup lang="ts">
import { monsterIcon } from '#shared/utils/monster-icons'

/** A monster icon. Works on a page and inside an SVG, such as the map. */
const props = withDefaults(
  defineProps<{ id: string | undefined; size?: number; x?: number; y?: number }>(),
  { size: 24, x: undefined, y: undefined },
)

const icon = computed(() => monsterIcon(props.id))
</script>
