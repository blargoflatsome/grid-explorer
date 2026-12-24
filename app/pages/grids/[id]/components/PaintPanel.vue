<template>
  <section aria-labelledby="paint-panel-heading" class="space-y-4">
    <header class="flex items-start justify-between gap-2">
      <h2 id="paint-panel-heading" class="text-2xl font-semibold">Painting</h2>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        aria-label="Stop painting"
        @click="emit('close')"
      />
    </header>
    <UFormField label="Paint with" :description="biome?.description || undefined">
      <USelect v-model="biomeId" :items="biomeItems" class="w-full" />
    </UFormField>
    <p class="text-muted text-sm">
      Click or drag across squares to paint them. Stop painting to open squares again.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useSquareMenus } from '../composables/useSquareMenus'

/** The side panel while painting biomes onto squares. */
const biomeId = defineModel<string>('biomeId', { required: true })
const emit = defineEmits<{ close: [] }>()

const library = useLibraryStore()
const { biomeItems } = useSquareMenus()
const biome = computed(() => library.biomeById.get(biomeId.value))
</script>
