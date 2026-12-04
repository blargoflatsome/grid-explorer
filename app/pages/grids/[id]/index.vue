<template>
  <UContainer class="py-6">
    <ULink to="/" class="text-muted hover:text-default mb-4 inline-flex items-center gap-1">
      <UIcon name="i-lucide-arrow-left" aria-hidden="true" />
      All grids
    </ULink>

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      title="This grid could not be opened"
      :description="errorMessage(error)"
    />

    <template v-else-if="grid">
      <header class="mb-6">
        <h1 class="text-3xl font-semibold">{{ grid.name }}</h1>
        <p class="text-muted mt-1">
          {{ grid.columns }} × {{ grid.rows }} squares<span v-if="grid.label">
            · {{ grid.label }}</span
          >
        </p>
      </header>

      <UAlert
        color="neutral"
        variant="subtle"
        icon="i-lucide-info"
        title="View only for now"
        description="Editing squares and Run mode are the next features to build."
        class="mb-6"
      />

      <GridMap :grid="grid" :biome-by-id="library.biomeById" />
    </template>
  </UContainer>
</template>

<script setup lang="ts">
import type { Grid } from '#shared/schemas/grid'
import GridMap from './components/GridMap.vue'

const route = useRoute()
const library = useLibraryStore()

const { data: grid, error } = await useFetch<Grid>(() => `/api/grids/${route.params.id}`)
await library.loadBiomes()

useHead({ title: () => (grid.value ? `${grid.value.name} · Grid Explorer` : 'Grid Explorer') })
</script>
