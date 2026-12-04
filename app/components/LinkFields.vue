<template>
  <div class="space-y-3">
    <ul v-if="rows.length" class="space-y-3">
      <li
        v-for="(row, index) in rows"
        :key="row.key"
        class="border-default space-y-2 rounded-md border p-3"
      >
        <UFormField :label="`Link ${index + 1} label`">
          <UInput v-model="row.label" class="w-full" />
        </UFormField>
        <UFormField :label="`Link ${index + 1} address`" :error="urlErrors[index]">
          <UInput v-model="row.url" type="url" :placeholder="URL_PLACEHOLDER" class="w-full" />
        </UFormField>
        <div class="flex justify-between gap-2">
          <UButton
            v-if="isUrl(row.url)"
            :to="row.url"
            target="_blank"
            rel="noopener noreferrer"
            icon="i-lucide-external-link"
            color="neutral"
            variant="link"
            size="sm"
          >
            Open {{ row.label || 'link' }}
          </UButton>
          <span v-else />
          <UButton
            icon="i-lucide-trash-2"
            color="neutral"
            variant="ghost"
            size="sm"
            @click="remove(index)"
          >
            Remove link {{ index + 1 }}
          </UButton>
        </div>
      </li>
    </ul>

    <UButton icon="i-lucide-plus" color="neutral" variant="outline" size="sm" @click="add">
      Add link
    </UButton>
  </div>
</template>

<script setup lang="ts">
import { linkSchema, type Link } from '#shared/schemas/library'

/**
 * Labelled web links, such as a vault page or a stat block. Rows can be half filled in while
 * typing; only finished links (a label and a full address) reach the model.
 */
const links = defineModel<Link[]>({ required: true })

interface Row {
  key: number
  label: string
  url: string
}

let nextKey = 0
const toRows = (list: Link[]): Row[] => list.map((l) => ({ key: nextKey++, ...l }))
const rows = ref<Row[]>(toRows(links.value))

// Bound rather than written in the template: vue-tsc misreads "//" in a plain attribute.
const URL_PLACEHOLDER = 'https://'

const isUrl = (url: string) => linkSchema.shape.url.safeParse(url).success
const urlErrors = computed(() =>
  rows.value.map((r) =>
    r.url && !isUrl(r.url) ? 'Use a full address, starting with https://' : false,
  ),
)

/** The finished links in the rows. */
function finished(): Link[] {
  return rows.value
    .map((r) => ({ label: r.label.trim(), url: r.url.trim() }))
    .filter((l) => linkSchema.safeParse(l).success)
}

function add(): void {
  rows.value.push({ key: nextKey++, label: '', url: '' })
}

function remove(index: number): void {
  rows.value.splice(index, 1)
}

watch(
  rows,
  () => {
    const next = finished()
    if (JSON.stringify(next) !== JSON.stringify(links.value)) links.value = next
  },
  { deep: true },
)

// When the links change from outside (Undo, another item), show them again.
watch(links, (list) => {
  if (JSON.stringify(list) !== JSON.stringify(finished())) rows.value = toRows(list)
})
</script>
