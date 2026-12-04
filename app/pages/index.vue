<template>
  <UContainer class="py-10">
    <header class="mb-8">
      <h1 class="text-3xl font-semibold">Grid Explorer</h1>
      <p class="text-muted mt-1">Build and run travel and hunting grids.</p>
    </header>

    <section aria-labelledby="grids-heading" class="mb-10">
      <h2 id="grids-heading" class="mb-3 text-xl font-semibold">Grids</h2>
      <UAlert
        color="neutral"
        variant="subtle"
        title="No grids yet"
        description="Making grids is the next feature to build."
      />
    </section>

    <section aria-labelledby="biomes-heading">
      <h2 id="biomes-heading" class="mb-3 text-xl font-semibold">Biomes in your library</h2>
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        title="The biome library could not be loaded"
        :description="error.statusMessage ?? error.message"
      />
      <ul v-else-if="biomes" class="flex flex-wrap gap-2">
        <li v-for="biome in biomes.items" :key="biome.id">
          <UBadge color="neutral" variant="outline" size="lg">
            <span
              class="inline-block size-3 rounded-sm"
              :style="{ backgroundColor: biome.color }"
              aria-hidden="true"
            />
            {{ biome.name }}
          </UBadge>
        </li>
      </ul>
    </section>
  </UContainer>
</template>

<script setup lang="ts">
import type { LibraryFile } from '#shared/schemas/library'

const { data: biomes, error } = await useFetch<LibraryFile<'biomes'>>('/api/library/biomes')
</script>
