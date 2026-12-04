<template>
  <UModal
    v-model:open="open"
    :title="grid ? `Delete ${grid.name}?` : 'Delete grid?'"
    description="The grid file moves to the trash folder inside your data folder. You can get it back from there."
  >
    <template #body>
      <UAlert v-if="deleteError" color="error" variant="subtle" :title="deleteError" class="mb-4" />
      <div class="flex justify-end gap-2">
        <UButton color="neutral" variant="ghost" @click="open = false">Cancel</UButton>
        <UButton color="error" :loading="deleting" @click="onDelete">Delete grid</UButton>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { GridSummary } from '#shared/schemas/grid'

/** Confirms moving a grid to the trash. Open while `grid` is set. */
const props = defineProps<{ grid: GridSummary | null }>()
const emit = defineEmits<{ close: []; deleted: [] }>()

const deleting = ref(false)
const deleteError = ref('')

const open = computed({
  get: () => props.grid !== null,
  set: (value) => {
    if (!value) emit('close')
  },
})

watch(
  () => props.grid,
  () => (deleteError.value = ''),
)

async function onDelete(): Promise<void> {
  if (!props.grid) return
  deleting.value = true
  try {
    await $fetch(`/api/grids/${props.grid.id}`, { method: 'DELETE' })
    emit('deleted')
  } catch (error) {
    deleteError.value = errorMessage(error)
  } finally {
    deleting.value = false
  }
}
</script>
