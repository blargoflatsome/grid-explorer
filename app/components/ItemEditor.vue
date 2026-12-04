<template>
  <div class="grid grid-cols-[16rem_1fr] items-start gap-6">
    <section :aria-labelledby="`${uid}-list`" class="space-y-3">
      <component :is="heading" :id="`${uid}-list`" class="text-xl font-semibold">
        {{ title }}
      </component>
      <UButton icon="i-lucide-plus" block @click="choose(undefined)">Add {{ noun }}</UButton>
      <ul v-if="items.length" class="space-y-1">
        <li v-for="item in items" :key="item.id">
          <UButton
            :color="item.id === selectedId ? 'primary' : 'neutral'"
            :variant="item.id === selectedId ? 'soft' : 'ghost'"
            :aria-current="item.id === selectedId ? 'true' : undefined"
            block
            class="justify-start"
            @click="choose(item)"
          >
            <span
              v-if="colorOf?.(item)"
              class="border-default size-4 shrink-0 rounded-sm border"
              :style="{ backgroundColor: colorOf(item) }"
              aria-hidden="true"
            />
            <span class="truncate">{{ nameOf(item) }}</span>
          </UButton>
        </li>
      </ul>
      <p v-else class="text-muted text-sm">No {{ plural }} yet.</p>
      <UButton
        v-if="exportItems && items.length"
        icon="i-lucide-download"
        color="neutral"
        variant="outline"
        size="sm"
        block
        @click="exportItems(items)"
      >
        Export all {{ plural }}
      </UButton>
    </section>

    <section v-if="editor.draft" :aria-labelledby="`${uid}-form`" class="min-w-0">
      <component :is="heading" :id="`${uid}-form`" class="mb-4 text-xl font-semibold">
        {{ original ? `Edit ${nameOf(original)}` : `New ${noun}` }}
      </component>
      <UForm
        :key="formKey"
        :schema="schema"
        :state="editor.draft"
        class="space-y-4"
        @submit="onSave"
        @error="onInvalid"
      >
        <slot name="fields" :editor="editor as { draft: T }" />

        <UAlert v-if="saveError" color="error" variant="subtle" :title="saveError" />
        <p v-if="invalid" class="text-error text-sm" role="alert">
          Some fields need fixing before this can be saved.
        </p>

        <div class="border-default flex flex-wrap items-center gap-2 border-t pt-4">
          <UButton type="submit" :loading="saving">Save {{ noun }}</UButton>
          <UButton color="neutral" variant="ghost" :disabled="!dirty" @click="discard">
            Discard changes
          </UButton>
          <span class="flex-1" />
          <UButton
            v-if="original && exportItems"
            icon="i-lucide-download"
            color="neutral"
            variant="outline"
            @click="exportItems([original])"
          >
            Export {{ noun }}
          </UButton>
          <UButton
            v-if="original"
            icon="i-lucide-trash-2"
            color="error"
            variant="outline"
            :disabled="Boolean(blockedReason)"
            @click="confirmingDelete = true"
          >
            Delete {{ noun }}
          </UButton>
        </div>
        <p v-if="blockedReason" class="text-muted text-sm">{{ blockedReason }}</p>
      </UForm>
    </section>
    <p v-else class="text-muted">Pick {{ aNoun }} to edit, or add a new one.</p>

    <UModal
      v-model:open="confirmingDelete"
      :title="original ? `Delete ${nameOf(original)}?` : 'Delete?'"
      :description="deleteWarning"
    >
      <template #body>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="confirmingDelete = false">
            Cancel
          </UButton>
          <UButton color="error" :loading="saving" @click="onDelete">Delete {{ noun }}</UButton>
        </div>
      </template>
    </UModal>

    <UModal
      :open="Boolean(pending)"
      title="Discard your changes?"
      :description="`Your changes to this ${noun} are not saved yet.`"
      @update:open="(open) => !open && (pending = undefined)"
    >
      <template #body>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="pending = undefined">
            Keep editing
          </UButton>
          <UButton color="warning" @click="discardAndGo">Discard changes</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts" generic="T extends { id: string }">
import type { z } from 'zod'
import { newItemId } from '#shared/utils/library'

/**
 * A list of items with a form for the chosen one: the library screen's biomes, encounters,
 * tables, monster types and line styles, and a grid's own encounter tables. The form fields
 * come from the `fields` slot, which edits `editor.draft`.
 */
const props = withDefaults(
  defineProps<{
    items: T[]
    schema: z.ZodType
    title: string
    noun: string
    plural: string
    nameOf: (item: T) => string
    blank: () => Omit<T, 'id'>
    save: (items: T[]) => Promise<void> | void
    colorOf?: (item: T) => string | undefined
    /** Why an item can't be deleted, such as a biome still in use. */
    deleteBlocked?: (item: T) => string | undefined
    deleteWarning?: string
    /** Saves items as a file. Without it there are no Export buttons. */
    exportItems?: (items: T[]) => void
    /** Ids a new item must not take besides the list's own, and a prefix for them. */
    takenIds?: string[]
    idPrefix?: string
    /** The heading level of the list and form titles. */
    level?: 2 | 3
  }>(),
  {
    colorOf: undefined,
    deleteBlocked: undefined,
    exportItems: undefined,
    deleteWarning: 'Anything that uses it will show it as unknown. Undo can’t bring it back.',
    takenIds: () => [],
    idPrefix: '',
    level: 2,
  },
)

defineSlots<{ fields(props: { editor: { draft: T } }): unknown }>()

const uid = useId()
const heading = computed(() => `h${props.level}`)
/** "a biome", "an encounter". */
const aNoun = computed(() => `${/^[aeiou]/i.test(props.noun) ? 'an' : 'a'} ${props.noun}`)

/** A placeholder id so a new item passes the schema; the real one is made from its name. */
const NEW_ID = 'new'

const clone = <V,>(value: V): V => JSON.parse(JSON.stringify(value)) as V

const editor = shallowReactive<{ draft?: T }>({})
const selectedId = ref<string>()
const formKey = ref(0)
const saving = ref(false)
const saveError = ref('')
const invalid = ref(false)
const confirmingDelete = ref(false)
/** An item waiting to open once unsaved changes are kept or discarded. */
const pending = ref<{ item?: T }>()

const original = computed(() => props.items.find((i) => i.id === selectedId.value))
const blockedReason = computed(() => (original.value ? props.deleteBlocked?.(original.value) : ''))
const dirty = computed(() => {
  if (!editor.draft) return false
  const base = original.value ?? { ...props.blank(), id: NEW_ID }
  return JSON.stringify(editor.draft) !== JSON.stringify(base)
})

function open(item: T | undefined): void {
  selectedId.value = item?.id
  editor.draft = reactive(item ? clone(item) : { ...clone(props.blank()), id: NEW_ID }) as T
  saveError.value = ''
  invalid.value = false
  formKey.value++
}

/** Opens an item, or a blank one, asking first if the open one has unsaved changes. */
function choose(item: T | undefined): void {
  if (dirty.value) pending.value = { item }
  else open(item)
}

function discardAndGo(): void {
  const next = pending.value
  pending.value = undefined
  if (next) open(next.item)
}

function discard(): void {
  open(original.value)
}

function onInvalid(): void {
  invalid.value = true
}

async function commit(items: T[]): Promise<boolean> {
  saving.value = true
  saveError.value = ''
  try {
    await props.save(items)
    return true
  } catch (error) {
    saveError.value = errorMessage(error)
    return false
  } finally {
    saving.value = false
  }
}

async function onSave(event: { data: unknown }): Promise<void> {
  invalid.value = false
  const data = event.data as T
  const isNew = !original.value
  const id = isNew
    ? newItemId(
        props.nameOf(data),
        [...props.items.map((i) => i.id), ...props.takenIds],
        props.idPrefix,
      )
    : data.id
  const item = { ...data, id }
  const items = isNew
    ? [...props.items, item]
    : props.items.map((i) => (i.id === item.id ? item : i))
  if (await commit(items)) open(props.items.find((i) => i.id === id) ?? item)
}

async function onDelete(): Promise<void> {
  const target = original.value
  if (!target) return
  if (await commit(props.items.filter((i) => i.id !== target.id))) {
    confirmingDelete.value = false
    selectedId.value = undefined
    editor.draft = undefined
  } else {
    confirmingDelete.value = false
  }
}

/** Opens an item from outside, such as one just imported. */
function select(id: string): void {
  const item = props.items.find((i) => i.id === id)
  if (item) choose(item)
}

defineExpose({ select })
</script>
