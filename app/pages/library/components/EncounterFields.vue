<template>
  <div class="space-y-4">
    <UFormField label="Title" name="title" required>
      <UInput v-model="encounter.title" class="w-full" />
    </UFormField>
    <UFormField label="Description" name="description">
      <UTextarea v-model="encounter.description" :rows="3" autoresize class="w-full" />
    </UFormField>
    <UFormField
      label="Monster type"
      name="monsterTypeId"
      help="When this encounter is rolled or picked, its monster can be placed with one click."
    >
      <USelect v-model="monsterTypeId" :items="monsterItems" class="w-64" />
    </UFormField>
    <fieldset>
      <legend class="mb-2 font-semibold">Links</legend>
      <LinkFields v-model="encounter.links" />
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import type { Encounter } from '#shared/schemas/library'

/** The fields of an encounter. Used inside a UForm. */
const encounter = defineModel<Encounter>({ required: true })

const library = useLibraryStore()
const monsterItems = computed(() => [
  { label: 'None', value: NONE },
  ...library.monsters.map((m) => ({ label: m.name, value: m.id })),
])

const monsterTypeId = computed({
  get: () => encounter.value.monsterTypeId ?? NONE,
  set: (value: string) => {
    if (value === NONE) delete encounter.value.monsterTypeId
    else encounter.value.monsterTypeId = value
  },
})
</script>
