<template>
  <div class="grid grid-cols-[1fr_6rem_6rem] gap-3">
    <UFormField label="Name" name="name" required>
      <UInput v-model="state.name" class="w-full" :autofocus="autofocus" />
    </UFormField>
    <UFormField label="Letters" name="letters" required help="1 to 3">
      <UInput v-model="state.letters" :maxlength="3" class="w-full" />
    </UFormField>
    <UFormField label="Color" name="color" required>
      <input
        v-model="state.color"
        type="color"
        aria-label="Color"
        class="border-default h-9 w-full cursor-pointer rounded-md border bg-transparent"
      />
    </UFormField>
  </div>
</template>

<script setup lang="ts">
import type { CustomToken } from '#shared/schemas/grid'

/** Name, letters and color of a one-off token. Used inside a UForm. */
const state = defineModel<CustomToken>({ required: true })
defineProps<{ autofocus?: boolean }>()
</script>
