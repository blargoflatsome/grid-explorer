<template>
  <div class="space-y-4">
    <div class="grid grid-cols-[1fr_6rem_6rem] gap-3">
      <UFormField label="Name" name="name" required>
        <UInput v-model="monster.name" class="w-full" />
      </UFormField>
      <UFormField label="Letters" name="letters" required help="1 to 3">
        <UInput v-model="monster.letters" :maxlength="3" class="w-full" />
      </UFormField>
      <UFormField label="Color" name="color" required>
        <ColorInput v-model="monster.color" label="Color" />
      </UFormField>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <UFormField label="Most copies on a grid" name="maxCount">
        <UInputNumber v-model="monster.maxCount" :min="1" :max="99" class="w-full" />
      </UFormField>
      <UFormField
        label="Next to it within"
        name="nearDistance"
        help="Squares away, diagonals count."
      >
        <UInputNumber v-model="monster.nearDistance" :min="1" :max="10" class="w-full" />
      </UFormField>
    </div>
    <UCheckbox
      v-model="monster.leavesTrail"
      label="Leaves a trail"
      description="Each move adds the square it left to its trail, stamped with the clock."
    />

    <fieldset class="space-y-3">
      <legend class="font-semibold">Clues</legend>
      <p class="text-muted text-sm">
        What a tracking check shows on a square, by where this monster is. The app fills in {age},
        {direction} and {count}.
      </p>
      <div
        v-for="situation in SITUATIONS"
        :key="situation.key"
        class="border-default space-y-2 rounded-md border p-3"
      >
        <p class="font-semibold">{{ situation.label }}</p>
        <UFormField :label="`${situation.label}: Success`" :name="`clues.${situation.key}.success`">
          <UTextarea
            v-model="monster.clues[situation.key].success"
            :rows="1"
            autoresize
            class="w-full"
          />
        </UFormField>
        <UFormField
          :label="`${situation.label}: Near miss`"
          :name="`clues.${situation.key}.nearMiss`"
        >
          <UTextarea
            v-model="monster.clues[situation.key].nearMiss"
            :rows="1"
            autoresize
            class="w-full"
          />
        </UFormField>
      </div>
    </fieldset>

    <fieldset>
      <legend class="mb-2 font-semibold">Links</legend>
      <LinkFields v-model="monster.links" />
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import type { MonsterType } from '#shared/schemas/library'

/** The fields of a monster or NPC type, with its clue text. Used inside a UForm. */
const monster = defineModel<MonsterType>({ required: true })

const SITUATIONS = [
  { key: 'onSquare', label: 'Monster on this square' },
  { key: 'onTrail', label: 'On its trail' },
  { key: 'nearby', label: 'Next to the monster' },
  { key: 'nowhere', label: 'Nowhere near' },
] as const
</script>
