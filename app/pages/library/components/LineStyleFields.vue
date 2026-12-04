<template>
  <div class="space-y-4">
    <div class="grid grid-cols-[1fr_6rem] gap-3">
      <UFormField label="Name" name="name" required>
        <UInput v-model="style.name" class="w-full" />
      </UFormField>
      <UFormField label="Color" name="color" required>
        <ColorInput v-model="style.color" label="Color" />
      </UFormField>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <UFormField label="Width" name="width" help="In pixels at normal size.">
        <UInputNumber v-model="style.width" :min="0.5" :max="20" :step="0.5" class="w-full" />
      </UFormField>
      <UFormField label="Pattern" name="pattern">
        <USelect v-model="style.pattern" :items="PATTERN_ITEMS" class="w-full" />
      </UFormField>
    </div>
    <svg viewBox="0 0 200 20" class="h-5 w-full max-w-xs" aria-hidden="true">
      <line
        x1="4"
        y1="10"
        x2="196"
        y2="10"
        :stroke="look.color"
        :stroke-width="look.width"
        :stroke-dasharray="look.dash"
        stroke-linecap="round"
      />
    </svg>
    <UFormField label="Label" name="label" help="Optional. Drawn along the line.">
      <UInput v-model="label" class="w-full" />
    </UFormField>
    <UFormField
      label="Note"
      name="note"
      help="Optional. Shown in the panel of every square the line crosses."
    >
      <UTextarea v-model="note" :rows="2" autoresize class="w-full" />
    </UFormField>
  </div>
</template>

<script setup lang="ts">
import type { LineStyle } from '#shared/schemas/library'

/** The fields of a line style. Used inside a UForm. */
const style = defineModel<LineStyle>({ required: true })

const look = computed(() => strokeLook(style.value))

const PATTERN_ITEMS = [
  { label: 'Solid', value: 'solid' },
  { label: 'Dashed', value: 'dashed' },
  { label: 'Dotted', value: 'dotted' },
]

/** A blank optional field is left out of the file. */
function optionalText(key: 'label' | 'note') {
  return computed({
    get: () => style.value[key] ?? '',
    set: (value: string) => {
      style.value[key] = value.trim() ? value : undefined
    },
  })
}
const label = optionalText('label')
const note = optionalText('note')
</script>
