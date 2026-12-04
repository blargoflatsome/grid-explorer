<template>
  <div class="space-y-4">
    <div class="grid grid-cols-[1fr_12rem] gap-3">
      <UFormField label="Name" name="name" required>
        <UInput v-model="table.name" class="w-full" />
      </UFormField>
      <UFormField label="Die" name="die" required>
        <USelect v-model="table.die" :items="DIE_ITEMS" class="w-full" />
      </UFormField>
    </div>

    <fieldset class="space-y-3">
      <legend class="mb-2 font-semibold">Entries</legend>
      <p class="text-muted text-sm">
        {{
          table.die === 'pick'
            ? 'Each entry has the same chance.'
            : `Each entry covers a range of ${table.die} rolls.`
        }}
        An entry gives an encounter or a roll on another table.
      </p>
      <ol v-if="table.entries.length" class="space-y-2">
        <li
          v-for="(entry, index) in table.entries"
          :key="index"
          class="border-default flex flex-wrap items-end gap-2 rounded-md border p-2"
        >
          <template v-if="table.die !== 'pick'">
            <UFormField :label="`Entry ${index + 1} from`" :name="`entries.${index}.range.min`">
              <UInputNumber v-model="entry.range.min" :min="1" class="w-24" />
            </UFormField>
            <UFormField label="to" :name="`entries.${index}.range.max`">
              <UInputNumber
                v-model="entry.range.max"
                :min="1"
                :aria-label="`Entry ${index + 1} to`"
                class="w-24"
              />
            </UFormField>
          </template>
          <UFormField
            :label="table.die === 'pick' ? `Entry ${index + 1}` : 'Gives'"
            :name="`entries.${index}`"
            class="min-w-48 flex-1"
          >
            <USelect
              :model-value="resultValue(entry)"
              :items="resultItems"
              class="w-full"
              @update:model-value="setResult(entry, $event)"
            />
          </UFormField>
          <UButton
            icon="i-lucide-trash-2"
            color="neutral"
            variant="ghost"
            :aria-label="`Remove entry ${index + 1}`"
            @click="table.entries.splice(index, 1)"
          />
        </li>
      </ol>
      <UButton
        icon="i-lucide-plus"
        color="neutral"
        variant="outline"
        size="sm"
        :disabled="!firstResult"
        @click="addEntry"
      >
        Add entry
      </UButton>
      <UAlert
        v-if="problems.length"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Check the ranges"
        :description="problems.join(' ')"
      />
    </fieldset>

    <fieldset>
      <legend class="mb-2 font-semibold">Links</legend>
      <LinkFields v-model="table.links" />
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import type { EncounterTable } from '#shared/schemas/library'
import { rangeProblems } from '#shared/utils/library'

type Entry = EncounterTable['entries'][number]
interface Choice {
  label: string
  value: string
}

/** The name, die, entries and links of an encounter table. Used inside a UForm. */
const table = defineModel<EncounterTable>({ required: true })
const props = defineProps<{
  encounters: Choice[]
  /** Tables an entry can point to. The table itself is left out. */
  tables: Choice[]
}>()

const ENCOUNTER = 'encounter:'
const TABLE = 'table:'

const otherTables = computed(() => props.tables.filter((t) => t.value !== table.value.id))
const resultItems = computed(() => [
  { type: 'label' as const, label: 'Encounters' },
  ...props.encounters.map((e) => ({ label: e.label, value: `${ENCOUNTER}${e.value}` })),
  ...(otherTables.value.length
    ? [
        { type: 'separator' as const },
        { type: 'label' as const, label: 'Roll on another table' },
        ...otherTables.value.map((t) => ({
          label: `Roll on ${t.label}`,
          value: `${TABLE}${t.value}`,
        })),
      ]
    : []),
])
const firstResult = computed(
  () => props.encounters[0]?.value && `${ENCOUNTER}${props.encounters[0].value}`,
)

const resultValue = (entry: Entry) =>
  entry.encounterId ? `${ENCOUNTER}${entry.encounterId}` : `${TABLE}${entry.tableId}`

function setResult(entry: Entry, value: string | undefined): void {
  if (!value) return
  if (value.startsWith(ENCOUNTER)) {
    entry.encounterId = value.slice(ENCOUNTER.length)
    delete entry.tableId
  } else {
    entry.tableId = value.slice(TABLE.length)
    delete entry.encounterId
  }
}

function addEntry(): void {
  const next = Math.max(0, ...table.value.entries.map((e) => e.range.max)) + 1
  const entry: Entry = { range: { min: next, max: next } }
  setResult(entry, firstResult.value || '')
  table.value.entries.push(entry)
}

const problems = computed(() => rangeProblems(table.value))
</script>
