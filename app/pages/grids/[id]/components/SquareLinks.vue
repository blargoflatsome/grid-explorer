<template>
  <section aria-labelledby="square-links-heading" class="space-y-3">
    <h3 id="square-links-heading" class="text-lg font-semibold">Links</h3>
    <p class="text-muted text-sm">
      Such as a vault page or a stat block. A link is saved once it has a label and a full web
      address.
    </p>
    <LinkFields v-model="links" />
  </section>
</template>

<script setup lang="ts">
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
