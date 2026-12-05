<template>
  <span
    class="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-black/40 text-[10px] font-bold"
    :style="{ backgroundColor: color, color: textColor }"
    aria-hidden="true"
  >
    <MonsterIcon v-if="icon" :id="icon" :size="15" />
    <template v-else>{{ letters }}</template>
  </span>
</template>

<script setup lang="ts">
/** A token's round marker, as drawn on the map, for lists and buttons. */
defineProps<{ letters: string; icon?: string; color: string; textColor: string }>()
</script>
