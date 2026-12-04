<template>
  <UModal
    v-model:open="open"
    title="New grid"
    description="Squares are labelled A1 at the top left."
  >
    <template #body>
      <UForm :schema="newGridSchema" :state="state" class="space-y-4" @submit="onSubmit">
        <UFormField label="Name" name="name" required>
          <UInput v-model="state.name" class="w-full" autofocus />
        </UFormField>

        <UFormField label="Campaign or session" name="label" hint="Optional">
          <UInput v-model="state.label" class="w-full" />
        </UFormField>

        <div class="grid grid-cols-2 gap-4">
          <UFormField :label="`Columns (1 to ${MAX_COLUMNS})`" name="columns" required>
            <UInputNumber v-model="state.columns" :min="1" :max="MAX_COLUMNS" class="w-full" />
          </UFormField>
          <UFormField :label="`Rows (1 to ${MAX_ROWS})`" name="rows" required>
            <UInputNumber v-model="state.rows" :min="1" :max="MAX_ROWS" class="w-full" />
          </UFormField>
        </div>

        <UFormField label="Biome for every square" name="defaultBiomeId" required>
          <USelect v-model="state.defaultBiomeId" :items="biomeItems" class="w-full" />
        </UFormField>

        <UAlert v-if="saveError" color="error" variant="subtle" :title="saveError" />

        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="open = false">Cancel</UButton>
          <UButton type="submit" :loading="saving">Create grid</UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { newGridSchema, type Grid, type NewGrid } from '#shared/schemas/grid'

const open = defineModel<boolean>('open', { required: true })

const library = useLibraryStore()

const blank = (): NewGrid => ({
  name: '',
  label: '',
  columns: 10,
  rows: 10,
  defaultBiomeId: gridBiomes.value[0]?.id ?? '',
})

/** Biomes that make sense for a whole grid; spot features like Road and Camp are left out. */
const gridBiomes = computed(() => library.biomes.filter((b) => b.canFillGrid))

const state = reactive<NewGrid>(blank())
const saving = ref(false)
const saveError = ref('')

const biomeItems = computed(() => gridBiomes.value.map((b) => ({ label: b.name, value: b.id })))

watch(open, async (isOpen) => {
  if (!isOpen) return
  saveError.value = ''
  try {
    await library.loadBiomes()
  } catch (error) {
    saveError.value = errorMessage(error)
  }
  Object.assign(state, blank())
})

async function onSubmit(event: FormSubmitEvent<NewGrid>): Promise<void> {
  saving.value = true
  saveError.value = ''
  try {
    const grid = await $fetch<Grid>('/api/grids', { method: 'POST', body: event.data })
    open.value = false
    await navigateTo(`/grids/${grid.id}`)
  } catch (error) {
    saveError.value = errorMessage(error)
  } finally {
    saving.value = false
  }
}
</script>
