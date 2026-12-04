<template>
  <section aria-labelledby="square-links-heading" class="space-y-3">
    <h3 id="square-links-heading" class="text-lg font-semibold">Links</h3>
    <p class="text-muted text-sm">
      Such as a vault page or a stat block. A link is saved once it has a label and a full web
      address.
    </p>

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
  </section>
</template>

<script setup lang="ts">
import { linkSchema, type Link } from '#shared/schemas/library'

const props = defineProps<{ label: string }>()

const gridStore = useGridStore()

interface Row {
  key: number
  label: string
  url: string
}

let nextKey = 0
/** Rows being edited, including ones not finished yet. Only finished rows are saved. */
const rows = ref<Row[]>(
  (gridStore.square(props.label).links ?? []).map((l) => ({ key: nextKey++, ...l })),
)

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

function commit(): void {
  gridStore.updateSquare(
    props.label,
    { links: finished() },
    { mergeKey: `${props.label}:links:${rows.value.length}` },
  )
}

function add(): void {
  rows.value.push({ key: nextKey++, label: '', url: '' })
}

function remove(index: number): void {
  rows.value.splice(index, 1)
}

watch(rows, commit, { deep: true })

// Undo and Redo change the saved links under the rows, so show them again.
watch(
  () => gridStore.square(props.label).links ?? [],
  (links) => {
    if (JSON.stringify(links) === JSON.stringify(finished())) return
    rows.value = links.map((l) => ({ key: nextKey++, ...l }))
  },
)
</script>
