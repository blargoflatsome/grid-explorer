import { defineStore } from 'pinia'
import type { Biome, LibraryFile } from '#shared/schemas/library'

/** The shared library, loaded once and used by every page. */
export const useLibraryStore = defineStore('library', () => {
  const biomes = ref<Biome[]>([])
  const biomesLoaded = ref(false)

  const biomeById = computed(() => new Map(biomes.value.map((b) => [b.id, b])))

  async function loadBiomes(): Promise<void> {
    if (biomesLoaded.value) return
    const file = await $fetch<LibraryFile<'biomes'>>('/api/library/biomes')
    biomes.value = file.items
    biomesLoaded.value = true
  }

  return { biomes, biomesLoaded, biomeById, loadBiomes }
})
