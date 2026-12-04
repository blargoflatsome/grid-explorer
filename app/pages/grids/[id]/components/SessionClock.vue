<template>
  <section aria-labelledby="clock-heading" class="mb-4 flex flex-wrap items-center gap-3">
    <h2 id="clock-heading" class="font-semibold">Clock</h2>
    <ol class="flex flex-wrap items-center gap-1" aria-hidden="true">
      <li
        v-for="box in boxes"
        :key="box.step"
        :title="box.name"
        class="flex h-5 min-w-5 items-center justify-center rounded-sm border-2 text-xs"
        :class="box.passed ? 'bg-primary border-primary text-inverted' : 'border-accented'"
      >
        <span v-if="box.deadline" class="px-1 font-semibold">{{ box.name }}</span>
      </li>
    </ol>
    <p class="text-sm" role="status">{{ nowText }}</p>
    <div class="flex gap-1">
      <UTooltip :text="`Back one ${singular}. Undoes token moves made in this ${singular}.`">
        <UButton
          color="neutral"
          variant="outline"
          size="sm"
          :aria-label="`−1 ${singular}`"
          :disabled="clock.current <= 0"
          @click="step(-1)"
        >
          −1
        </UButton>
      </UTooltip>
      <UTooltip :text="`On one ${singular}. Logs where everyone is.`">
        <UButton
          color="neutral"
          variant="outline"
          size="sm"
          :aria-label="`+1 ${singular}`"
          :disabled="clock.current >= clock.length"
          @click="step(1)"
        >
          +1
        </UButton>
      </UTooltip>
    </div>

    <UPopover v-if="editable" v-model:open="settingsOpen">
      <UButton icon="i-lucide-settings-2" color="neutral" variant="outline" size="sm">
        Clock settings
      </UButton>
      <template #content>
        <UForm
          :schema="settingsSchema"
          :state="settings"
          class="w-80 space-y-3 p-4"
          @submit="saveSettings"
        >
          <h3 class="text-lg font-semibold">Clock settings</h3>
          <div class="grid grid-cols-2 gap-3">
            <UFormField label="Unit" name="unit" help="Such as hours, watches or days.">
              <UInput v-model="settings.unit" class="w-full" />
            </UFormField>
            <UFormField label="Steps" name="length" :help="`1 to ${MAX_LENGTH}`">
              <UInputNumber v-model="settings.length" :min="1" :max="MAX_LENGTH" class="w-full" />
            </UFormField>
          </div>
          <UFormField
            label="Deadline"
            name="deadlineLabel"
            help="Optional. Names the final box, such as Dusk."
          >
            <UInput v-model="settings.deadlineLabel" :maxlength="40" class="w-full" />
          </UFormField>
          <UFormField
            label="When it's reached"
            name="deadlineNote"
            help="Shown when the clock reaches the deadline."
          >
            <UTextarea
              v-model="settings.deadlineNote"
              :rows="2"
              autoresize
              class="w-full"
              :disabled="!settings.deadlineLabel.trim()"
            />
          </UFormField>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="settingsOpen = false">Cancel</UButton>
            <UButton type="submit">Save</UButton>
          </div>
        </UForm>
      </template>
    </UPopover>

    <UButton
      icon="i-lucide-scroll-text"
      color="neutral"
      variant="outline"
      size="sm"
      @click="logOpen = true"
    >
      Session log
    </UButton>
    <SessionLog v-model:open="logOpen" />
  </section>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { clockSchema, type Clock } from '#shared/schemas/grid'
import { boxName, singularUnit, stepName } from '#shared/utils/clock'
import SessionLog from './SessionLog.vue'

const props = defineProps<{ clock: Clock; editable: boolean }>()
/** After the clock moves, with the step it left. */
const emit = defineEmits<{ stepped: [delta: 1 | -1, left: number] }>()

const gridStore = useGridStore()

const MAX_LENGTH = 100
const singular = computed(() => singularUnit(props.clock.unit))

const boxes = computed(() =>
  Array.from({ length: props.clock.length }, (_, i) => {
    const step = i + 1
    return {
      step,
      name: boxName(step, props.clock),
      passed: step <= props.clock.current,
      deadline: Boolean(props.clock.deadline) && step === props.clock.length,
    }
  }),
)

const nowText = computed(() => {
  const { current, length, unit, deadline } = props.clock
  const now = current === 0 ? 'Start' : boxName(current, props.clock)
  const of = `${current} of ${length} ${unit}`
  const until =
    deadline && current < length ? `, ${deadline.label} at ${stepName(length, unit)}` : ''
  return `${now} (${of}${until})`
})

function step(delta: 1 | -1): void {
  const left = props.clock.current
  if (gridStore.stepClock(delta)) emit('stepped', delta, left)
}

// Settings: unit, number of steps and an optional deadline.
const settingsSchema = z.object({
  unit: clockSchema.shape.unit,
  length: z.int().min(1).max(MAX_LENGTH),
  deadlineLabel: z.string().trim().max(40),
  deadlineNote: z.string(),
})
type Settings = z.infer<typeof settingsSchema>

const settingsOpen = ref(false)
const settings = ref<Settings>({ unit: '', length: 1, deadlineLabel: '', deadlineNote: '' })
watch(settingsOpen, (open) => {
  if (!open) return
  const { unit, length, deadline } = props.clock
  settings.value = {
    unit,
    length,
    deadlineLabel: deadline?.label ?? '',
    deadlineNote: deadline?.note ?? '',
  }
})

function saveSettings(event: FormSubmitEvent<Settings>): void {
  const { unit, length, deadlineLabel, deadlineNote } = event.data
  gridStore.setClockSettings({
    unit,
    length,
    deadline: deadlineLabel ? { label: deadlineLabel, note: deadlineNote.trim() } : undefined,
  })
  settingsOpen.value = false
}

const logOpen = ref(false)
</script>
