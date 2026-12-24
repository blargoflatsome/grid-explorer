<template>
  <PanelSection
    v-if="crossing.length"
    title="Lines here"
    :heading-id="headingId"
    :badge="crossing.length"
  >
    <ul class="space-y-1 text-sm">
      <li v-for="line in crossing" :key="line.id">
        <span class="font-semibold">{{ line.name }}</span><span v-if="line.note"
          >: {{ line.note }}</span
        >
      </li>
    </ul>
  </PanelSection>
</template>

<script setup lang="ts">
import { squaresCrossed } from '#shared/utils/lines'
import PanelSection from './PanelSection.vue'

/** The lines that cross a square, each style once, with the style's note. */
const props = defineProps<{ label: string; headingId: string }>()

const gridStore = useGridStore()
const library = useLibraryStore()

const crossing = computed(() => {
  const g = gridStore.grid
  if (!g) return []
  const styleIds = new Set(
    g.lines.filter((l) => squaresCrossed(l.points, g).includes(props.label)).map((l) => l.styleId),
  )
  return [...styleIds].map((id) => {
    const style = library.lineStyleById.get(id)
    return { id, name: style?.name ?? 'Unknown line style', note: style?.note }
  })
})
</script>
