<template>
  <section aria-labelledby="clock-heading" class="flex flex-wrap items-center gap-3">
    <h2 id="clock-heading" class="text-muted text-sm font-semibold">Clock</h2>
    <ol class="flex flex-wrap items-center gap-1" aria-label="Clock steps">
      <li v-for="box in boxes" :key="box.step">
        <button
          type="button"
          :title="`Go to ${box.name}`"
          :aria-label="`Go to ${box.name}`"
          :aria-current="box.step === clock.current ? 'step' : undefined"
          class="hover:border-primary focus-visible:outline-primary flex h-6 min-w-6 items-center justify-center rounded-sm border-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-1"
          :class="box.passed ? 'bg-primary border-primary text-inverted' : 'border-accented'"
          @click="goTo(box.step)"
        >
          <span v-if="box.deadline" class="px-1 font-semibold">{{ box.name }}</span>
        </button>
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
      <UTooltip :text="`On one ${singular}. Logs where everyone is, then makes planned moves.`">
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

    <UDropdownMenu :items="menuItems">
      <UButton
        icon="i-lucide-ellipsis"
        color="neutral"
        variant="ghost"
        size="sm"
        aria-label="Clock options"
      />
    </UDropdownMenu>

    <UModal v-model:open="settingsOpen" title="Clock settings">
      <template #body>
        <UForm :schema="settingsSchema" :state="settings" class="space-y-3" @submit="saveSettings">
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
    </UModal>
    <SessionLog v-model:open="logOpen" />
  </section>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { DropdownMenuItem, FormSubmitEvent } from '@nuxt/ui'
import { clockSchema, type Clock } from '#shared/schemas/grid'
import { boxName, singularUnit, stepName } from '#shared/utils/clock'
import SessionLog from './SessionLog.vue'

const props = defineProps<{ clock: Clock; editable: boolean }>()
/** After the clock moves, with the step it left. */
const emit = defineEmits<{ stepped: [delta: 1 | -1, left: number, moved: string[]] }>()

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
  const moved = gridStore.stepClock(delta)
  if (moved) emit('stepped', delta, left, moved)
}

/**
 * Sets the clock to a step by moving one step at a time, so every step it passes is logged
 * and planned moves happen, the same as pressing +1 or −1 that many times.
 */
function goTo(target: number): void {
  // Read the store's clock: the prop only updates after the next render.
  const current = () => gridStore.grid?.clock.current ?? target
  const start = current()
  const delta = target > start ? 1 : -1
  const moved = new Set<string>()
  let left = start
  while (current() !== target) {
    left = current()
    const stepMoved = gridStore.stepClock(delta)
    if (!stepMoved) break
    stepMoved.forEach((id) => moved.add(id))
  }
  if (current() !== start) emit('stepped', delta, left, [...moved])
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

const menuItems = computed<DropdownMenuItem[]>(() => [
  ...(props.editable
    ? [
        {
          label: 'Clock settings…',
          icon: 'i-lucide-settings-2',
          onSelect: () => {
            settingsOpen.value = true
          },
        },
      ]
    : []),
  {
    label: 'Session log',
    icon: 'i-lucide-scroll-text',
    onSelect: () => {
      logOpen.value = true
    },
  },
])
</script>
