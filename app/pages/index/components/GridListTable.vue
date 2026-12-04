<template>
  <UTable :data="grids" :columns="columns" caption="Saved grids, newest edited first">
    <template #name-cell="{ row }">
      <ULink :to="`/grids/${row.original.id}`" class="text-primary font-semibold hover:underline">
        {{ row.original.name }}
      </ULink>
    </template>

    <template #size-cell="{ row }"> {{ row.original.columns }} × {{ row.original.rows }} </template>

    <template #updatedAt-cell="{ row }">
      <time :datetime="row.original.updatedAt">{{ formatDateTime(row.original.updatedAt) }}</time>
    </template>

    <template #actions-cell="{ row }">
      <div class="flex justify-end gap-1">
        <UButton
          icon="i-lucide-play"
          color="neutral"
          variant="ghost"
          :to="`/grids/${row.original.id}?mode=run`"
          :aria-label="`Run ${row.original.name}`"
        />
        <UButton
          icon="i-lucide-copy"
          color="neutral"
          variant="ghost"
          :aria-label="`Copy ${row.original.name}`"
          @click="emit('copy', row.original)"
        />
        <UButton
          icon="i-lucide-download"
          color="neutral"
          variant="ghost"
          :aria-label="`Export ${row.original.name}`"
          @click="emit('export', row.original)"
        />
        <UButton
          icon="i-lucide-pencil"
          color="neutral"
          variant="ghost"
          :aria-label="`Rename ${row.original.name}`"
          @click="emit('rename', row.original)"
        />
        <UButton
          icon="i-lucide-trash-2"
          color="error"
          variant="ghost"
          :aria-label="`Delete ${row.original.name}`"
          @click="emit('delete', row.original)"
        />
      </div>
    </template>
  </UTable>
</template>

<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { GridSummary } from '#shared/schemas/grid'

defineProps<{ grids: GridSummary[] }>()

const emit = defineEmits<{
  copy: [grid: GridSummary]
  rename: [grid: GridSummary]
  export: [grid: GridSummary]
  delete: [grid: GridSummary]
}>()

const columns: TableColumn<GridSummary>[] = [
  { accessorKey: 'name', header: 'Name' },
  { id: 'size', header: 'Size' },
  { accessorKey: 'label', header: 'Campaign or session' },
  { accessorKey: 'updatedAt', header: 'Last edited' },
  { id: 'actions', header: 'Actions', meta: { class: { th: 'sr-only' } } },
]
</script>
