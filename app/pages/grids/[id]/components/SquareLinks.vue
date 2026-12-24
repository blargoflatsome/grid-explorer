<template>
  <PanelSection title="Links" heading-id="square-links-heading" :badge="links.length">
    <p class="text-muted text-sm">
      Such as a vault page or a stat block. A link is saved once it has a label and a full web
      address.
    </p>
    <LinkFields v-model="links" />
  </PanelSection>
</template>

<script setup lang="ts">
import PanelSection from './PanelSection.vue'

const props = defineProps<{ label: string }>()

const gridStore = useGridStore()

const links = computed({
  get: () => gridStore.square(props.label).links ?? [],
  set: (value) =>
    gridStore.updateSquare(
      props.label,
      { links: value },
      { mergeKey: `${props.label}:links:${value.length}` },
    ),
})
</script>
