<template>
  <UModal v-model:open="open" :title="title" :description="grid ? `Grid: ${grid.name}` : undefined">
    <template #body>
      <UForm :schema="copyGridSchema" :state="state" class="space-y-4" @submit="onSubmit">
        <UFormField label="Name" name="name" required>
          <UInput v-model="state.name" class="w-full" autofocus />
        </UFormField>

        <UAlert v-if="saveError" color="error" variant="subtle" :title="saveError" />

        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="open = false">Cancel</UButton>
          <UButton type="submit" :loading="saving">{{ submitLabel }}</UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { copyGridSchema, type GridSummary } from '#shared/schemas/grid'

/** Asks for a grid name, for Copy and Rename. Open while `grid` is set. */
const props = defineProps<{
  grid: GridSummary | null
  title: string
  submitLabel: string
  initialName: string
  save: (grid: GridSummary, name: string) => Promise<void>
}>()

const emit = defineEmits<{ close: [] }>()

const state = reactive({ name: '' })
const saving = ref(false)
const saveError = ref('')

const open = computed({
  get: () => props.grid !== null,
  set: (value) => {
    if (!value) emit('close')
  },
})

watch(
  () => props.grid,
  (grid) => {
    if (!grid) return
    state.name = props.initialName
    saveError.value = ''
  },
)

async function onSubmit(event: FormSubmitEvent<{ name: string }>): Promise<void> {
  if (!props.grid) return
  saving.value = true
  saveError.value = ''
  try {
    await props.save(props.grid, event.data.name)
    emit('close')
  } catch (error) {
    saveError.value = errorMessage(error)
  } finally {
    saving.value = false
  }
}
</script>
