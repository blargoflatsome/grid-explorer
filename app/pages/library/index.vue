<template>
  <UContainer class="py-6">
    <ULink to="/" class="text-muted hover:text-default mb-4 inline-flex items-center gap-1">
      <UIcon name="i-lucide-arrow-left" aria-hidden="true" />
      All grids
    </ULink>

    <header class="mb-6">
      <h1 class="text-3xl font-semibold">Library</h1>
      <p class="text-muted mt-1">
        The reusable pieces every grid draws from. A change here shows in every grid that uses it.
      </p>
    </header>

    <UAlert
      v-if="loadError"
      color="error"
      variant="subtle"
      title="The library could not be loaded"
      :description="loadError"
    />

    <template v-else>
      <UTabs v-model="tab" :items="TABS" :content="false" class="mb-6" />

      <ItemEditor
        v-if="tab === 'biomes'"
        :key="tab"
        :items="library.biomes"
        :schema="biomeSchema"
        title="Biomes"
        noun="biome"
        plural="biomes"
        :name-of="(b) => b.name"
        :color-of="(b) => b.color"
        :blank="blankBiome"
        :save="(items) => library.save('biomes', items)"
        :delete-blocked="biomeInUse"
        delete-warning="The biome is removed from the library. Undo can’t bring it back."
      >
        <template #fields="{ editor }">
          <BiomeFields v-model="editor.draft" />
        </template>
      </ItemEditor>

      <ItemEditor
        v-else-if="tab === 'encounters'"
        :key="tab"
        :items="library.encounters"
        :schema="encounterSchema"
        title="Encounters"
        noun="encounter"
        plural="encounters"
        :name-of="(e) => e.title"
        :blank="() => ({ title: '', description: '', links: [] })"
        :save="(items) => library.save('encounters', items)"
      >
        <template #fields="{ editor }">
          <EncounterFields v-model="editor.draft" />
        </template>
      </ItemEditor>

      <ItemEditor
        v-else-if="tab === 'encounter-tables'"
        :key="tab"
        :items="library.encounterTables"
        :schema="encounterTableSchema"
        title="Encounter tables"
        noun="table"
        plural="tables"
        :name-of="(t) => t.name"
        :blank="() => ({ name: '', die: 'd6' as const, entries: [], links: [] })"
        :save="(items) => library.save('encounter-tables', items)"
      >
        <template #fields="{ editor }">
          <EncounterTableFields
            v-model="editor.draft"
            :encounters="encounterItems"
            :tables="tableItems"
          />
        </template>
      </ItemEditor>

      <ItemEditor
        v-else-if="tab === 'monsters'"
        :key="tab"
        :items="library.monsters"
        :schema="monsterTypeSchema"
        title="Monster types"
        noun="monster type"
        plural="monster types"
        :name-of="(m) => m.name"
        :color-of="(m) => m.color"
        :blank="blankMonster"
        :save="(items) => library.save('monsters', items)"
      >
        <template #fields="{ editor }">
          <MonsterFields v-model="editor.draft" />
        </template>
      </ItemEditor>

      <ItemEditor
        v-else
        :key="tab"
        :items="library.lineStyles"
        :schema="lineStyleSchema"
        title="Line styles"
        noun="line style"
        plural="line styles"
        :name-of="(s) => s.name"
        :color-of="(s) => s.color"
        :blank="() => ({ name: '', color: '#8b5a2b', width: 3, pattern: 'solid' as const })"
        :save="(items) => library.save('line-styles', items)"
      >
        <template #fields="{ editor }">
          <LineStyleFields v-model="editor.draft" />
        </template>
      </ItemEditor>
    </template>
  </UContainer>
</template>

<script setup lang="ts">
import {
  biomeSchema,
  encounterSchema,
  encounterTableSchema,
  isLibraryKind,
  lineStyleSchema,
  monsterTypeSchema,
  type Biome,
  type LibraryKind,
  type MonsterType,
} from '#shared/schemas/library'
import BiomeFields from './components/BiomeFields.vue'
import EncounterFields from './components/EncounterFields.vue'
import LineStyleFields from './components/LineStyleFields.vue'
import MonsterFields from './components/MonsterFields.vue'

const route = useRoute()
const router = useRouter()
const library = useLibraryStore()
const loadError = ref('')

const TABS: { label: string; value: LibraryKind; icon: string }[] = [
  { label: 'Biomes', value: 'biomes', icon: 'i-lucide-trees' },
  { label: 'Encounters', value: 'encounters', icon: 'i-lucide-swords' },
  { label: 'Encounter tables', value: 'encounter-tables', icon: 'i-lucide-dices' },
  { label: 'Monster types', value: 'monsters', icon: 'i-lucide-paw-print' },
  { label: 'Line styles', value: 'line-styles', icon: 'i-lucide-spline' },
]

// The open tab is kept in the address.
const tab = computed({
  get: (): LibraryKind => (isLibraryKind(route.query.tab) ? route.query.tab : 'biomes'),
  set: (value: string | number) => void router.replace({ query: { tab: String(value) } }),
})

/** The grids that use each biome, so a biome in use can't be deleted. */
const biomeUsage = ref<Record<string, string[]>>({})

async function loadUsage(): Promise<void> {
  biomeUsage.value = (
    await $fetch<{ biomes: Record<string, string[]> }>('/api/library/usage')
  ).biomes
}

try {
  await Promise.all([library.loadAll(), loadUsage()])
} catch (error) {
  loadError.value = errorMessage(error)
}

function biomeInUse(biome: Biome): string | undefined {
  const grids = biomeUsage.value[biome.id]
  return grids?.length
    ? `Used by ${grids.join(', ')}. Change those squares to another biome before deleting it.`
    : undefined
}

const blankBiome = (): Omit<Biome, 'id'> => ({
  name: '',
  color: '#7a8f5a',
  description: '',
  canFillGrid: true,
  links: [],
})

const blankClues = () => ({ success: '', nearMiss: '' })
const blankMonster = (): Omit<MonsterType, 'id'> => ({
  name: '',
  letters: '',
  color: '#6b6b6b',
  maxCount: 1,
  leavesTrail: true,
  nearDistance: 1,
  clues: {
    onSquare: blankClues(),
    onTrail: blankClues(),
    nearby: blankClues(),
    nowhere: blankClues(),
  },
  links: [],
})

const encounterItems = computed(() =>
  library.encounters.map((e) => ({ label: e.title, value: e.id })),
)
const tableItems = computed(() =>
  library.encounterTables.map((t) => ({ label: t.name, value: t.id })),
)

useHead({ title: 'Library · Grid Explorer' })
</script>
