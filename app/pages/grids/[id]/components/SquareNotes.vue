<template>
  <section aria-labelledby="square-notes-heading" class="space-y-2">
    <h3 id="square-notes-heading" class="text-lg font-semibold">Notes</h3>
    <UFormField label="DM notes" help="For running the square. Editable in both modes.">
      <UTextarea v-model="notes" autoresize :rows="3" class="w-full" />
    </UFormField>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{ label: string }>()

const gridStore = useGridStore()

const notes = computed({
  get: () => gridStore.square(props.label).notes ?? '',
  // Typing in the field is undone in one step.
  set: (value: string) =>
    gridStore.updateSquare(props.label, { notes: value }, { mergeKey: `${props.label}:notes` }),
})
</script>
