<template>
  <PanelSection
    title="Notes"
    heading-id="square-notes-heading"
    :badge="notes.trim() ? 'Written' : undefined"
  >
    <UFormField label="DM notes" help="For running the square. Editable in both modes.">
      <UTextarea v-model="notes" autoresize :rows="3" class="w-full" />
    </UFormField>
  </PanelSection>
</template>

<script setup lang="ts">
import PanelSection from './PanelSection.vue'

const props = defineProps<{ label: string }>()

const gridStore = useGridStore()

const notes = computed({
  get: () => gridStore.square(props.label).notes ?? '',
  // Typing in the field is undone in one step.
  set: (value: string) =>
    gridStore.updateSquare(props.label, { notes: value }, { mergeKey: `${props.label}:notes` }),
})
</script>
