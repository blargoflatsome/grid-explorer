<template>
  <UPopover>
    <UButton icon="i-lucide-layers" color="neutral" variant="outline">
      Layers<span v-if="hidden.length" class="text-muted">({{ hidden.length }} hidden)</span>
    </UButton>
    <template #content>
      <fieldset class="w-64 space-y-2 p-4">
        <legend class="mb-2 text-lg font-semibold">Show lines</legend>
        <p v-if="!library.lineStyles.length" class="text-muted text-sm">No line styles.</p>
        <UCheckbox
          v-for="style in library.lineStyles"
          :key="style.id"
          :model-value="!hidden.includes(style.id)"
          :label="`${style.name} (${counts.get(style.id) ?? 0})`"
          @update:model-value="toggle(style.id, Boolean($event))"
        />
      </fieldset>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
/** Line styles whose lines are hidden. Not saved: it only changes the view. */
const hidden = defineModel<string[]>({ required: true })

const gridStore = useGridStore()
const library = useLibraryStore()

const counts = computed(() => {
  const map = new Map<string, number>()
  for (const line of gridStore.grid?.lines ?? []) {
    map.set(line.styleId, (map.get(line.styleId) ?? 0) + 1)
  }
  return map
})

function toggle(id: string, shown: boolean): void {
  hidden.value = shown ? hidden.value.filter((h) => h !== id) : [...hidden.value, id]
}
</script>
