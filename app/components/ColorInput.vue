<template>
  <input
    v-model="color"
    type="color"
    :aria-label="label"
    class="border-default h-9 w-full cursor-pointer rounded-md border bg-transparent"
  />
</template>

<script setup lang="ts">
/** A native color picker that fits the Nuxt UI form fields. */
const color = defineModel<string>({ required: true })
defineProps<{ label: string }>()
</script>
