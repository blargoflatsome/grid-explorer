<template>
  <div class="space-y-4">
    <div class="grid grid-cols-[1fr_6rem] gap-3">
      <UFormField label="Name" name="name" required>
        <UInput v-model="biome.name" class="w-full" />
      </UFormField>
      <UFormField label="Color" name="color" required>
        <ColorInput v-model="biome.color" label="Color" />
      </UFormField>
    </div>
    <UFormField label="Description" name="description">
      <UTextarea v-model="biome.description" :rows="2" autoresize class="w-full" />
    </UFormField>
    <UCheckbox
      v-model="biome.canFillGrid"
      label="Offer as the biome for every square of a new grid"
      description="Turn off for spot features such as a road or a camp."
    />
    <UFormField
      label="Tracking note"
      name="trackingNote"
      help="Added to every tracking tier on its squares, such as “the current may have washed the trail away”."
    >
      <UInput v-model="trackingNote" class="w-full" />
    </UFormField>

    <fieldset class="space-y-3">
      <legend class="mb-2 font-semibold">Rule</legend>
      <UCheckbox
        :model-value="Boolean(biome.rule)"
        label="This biome has a rule"
        description="A reminder plus an optional roll, shown with a Roll button in Run mode."
        @update:model-value="toggleRule"
      />
      <template v-if="biome.rule">
        <UFormField label="Reminder" name="rule.reminder" required>
          <UTextarea v-model="biome.rule.reminder" :rows="2" autoresize class="w-full" />
        </UFormField>
        <UFormField label="Roll" name="rule.die">
          <USelect v-model="ruleDie" :items="ruleDieItems" class="w-48" />
        </UFormField>
        <template v-if="biome.rule.die">
          <ol v-if="biome.rule.outcomes.length" class="space-y-2">
            <li
              v-for="(outcome, index) in biome.rule.outcomes"
              :key="index"
              class="border-default flex flex-wrap items-end gap-2 rounded-md border p-2"
            >
              <template v-if="biome.rule.die !== 'pick'">
                <UFormField
                  :label="`Outcome ${index + 1} from`"
                  :name="`rule.outcomes.${index}.range.min`"
                >
                  <UInputNumber v-model="outcome.range.min" :min="1" class="w-24" />
                </UFormField>
                <UFormField label="to" :name="`rule.outcomes.${index}.range.max`">
                  <UInputNumber
                    v-model="outcome.range.max"
                    :min="1"
                    :aria-label="`Outcome ${index + 1} to`"
                    class="w-24"
                  />
                </UFormField>
              </template>
              <UFormField
                :label="biome.rule.die === 'pick' ? `Outcome ${index + 1}` : 'What happens'"
                :name="`rule.outcomes.${index}.text`"
                class="min-w-48 flex-1"
              >
                <UInput v-model="outcome.text" class="w-full" />
              </UFormField>
              <UButton
                icon="i-lucide-trash-2"
                color="neutral"
                variant="ghost"
                :aria-label="`Remove outcome ${index + 1}`"
                @click="biome.rule.outcomes.splice(index, 1)"
              />
            </li>
          </ol>
          <UButton
            icon="i-lucide-plus"
            color="neutral"
            variant="outline"
            size="sm"
            @click="addOutcome"
          >
            Add outcome
          </UButton>
        </template>
      </template>
    </fieldset>

    <fieldset>
      <legend class="mb-2 font-semibold">Links</legend>
      <LinkFields v-model="biome.links" />
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import type { Biome, Die } from '#shared/schemas/library'

/** The fields of a biome. Used inside a UForm. */
const biome = defineModel<Biome>({ required: true })

const ruleDieItems = [{ label: 'No roll', value: NONE }, ...DIE_ITEMS]

const ruleDie = computed({
  get: () => biome.value.rule?.die ?? NONE,
  set: (value: string) => {
    const rule = biome.value.rule
    if (!rule) return
    if (value === NONE) delete rule.die
    else rule.die = value as Die
  },
})

/** A blank note is left out of the file. */
const trackingNote = computed({
  get: () => biome.value.trackingNote ?? '',
  set: (value: string) => {
    if (value.trim()) biome.value.trackingNote = value
    else delete biome.value.trackingNote
  },
})

function toggleRule(on: boolean | 'indeterminate'): void {
  if (on === true) biome.value.rule = { reminder: '', outcomes: [] }
  else delete biome.value.rule
}

function addOutcome(): void {
  const outcomes = biome.value.rule?.outcomes
  if (!outcomes) return
  const next = Math.max(0, ...outcomes.map((o) => o.range.max)) + 1
  outcomes.push({ range: { min: next, max: next }, text: '' })
}
</script>
