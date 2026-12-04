<template>
  <section :aria-labelledby="headingId" class="space-y-3">
    <h3 :id="headingId" class="text-lg font-semibold">Timed events</h3>
    <p v-if="!events.length" class="text-muted text-sm">
      {{
        editable
          ? 'None. Add a note that shows when the clock reaches a step.'
          : 'None tied to the clock here.'
      }}
    </p>
    <ul v-else class="space-y-2 text-sm">
      <li v-for="event in events" :key="event.id" class="flex items-start justify-between gap-2">
        <p>
          <span class="font-semibold">{{ stepLabel(event) }}</span>
          <span v-if="targets.length > 1" class="text-muted"> · {{ targetName(event.target) }}</span
          >: {{ event.note }}
        </p>
        <UButton
          v-if="editable"
          icon="i-lucide-x"
          size="xs"
          color="neutral"
          variant="ghost"
          :aria-label="`Remove the ${stepLabel(event)} event`"
          @click="gridStore.removeTimedEvent(event.id)"
        />
      </li>
    </ul>

    <UForm
      v-if="editable && clock"
      ref="form"
      :schema="formSchema"
      :state="state"
      class="space-y-2"
      @submit="add"
    >
      <div class="grid grid-cols-2 gap-2">
        <UFormField label="At" name="step">
          <USelect v-model="state.step" :items="stepItems" class="w-full" />
        </UFormField>
        <UFormField v-if="targets.length > 1" label="For" name="target">
          <USelect v-model="state.target" :items="targetItems" class="w-full" />
        </UFormField>
      </div>
      <UFormField label="What happens" name="note">
        <UInput v-model="state.note" class="w-full" />
      </UFormField>
      <UButton type="submit" size="sm" color="neutral" variant="outline" icon="i-lucide-plus">
        Add timed event
      </UButton>
    </UForm>
  </section>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { timedEventSchema, type TimedEventTarget } from '#shared/schemas/grid'
import { boxName } from '#shared/utils/clock'
import { useTimedEvents } from '../composables/useTimedEvents'

/** The things this list is about, the first one picked by default (a square, then its biome). */
const props = defineProps<{ targets: TimedEventTarget[]; editable: boolean; headingId: string }>()

const gridStore = useGridStore()
const { targetName, stepLabel } = useTimedEvents()

const clock = computed(() => gridStore.grid?.clock)
const keyOf = (t: TimedEventTarget) => JSON.stringify(t)
const targetKeys = computed(() => new Set(props.targets.map(keyOf)))

const events = computed(() =>
  (gridStore.grid?.timedEvents ?? [])
    .filter((e) => targetKeys.value.has(keyOf(e.target)))
    .sort((a, b) => a.step - b.step),
)

const stepItems = computed(() =>
  Array.from({ length: clock.value?.length ?? 0 }, (_, i) => ({
    label: boxName(i + 1, clock.value!),
    value: i + 1,
  })),
)
const targetItems = computed(() =>
  props.targets.map((t) => ({ label: targetName(t), value: keyOf(t) })),
)

const formSchema = z.object({
  step: z.int().min(1),
  target: z.string(),
  note: timedEventSchema.shape.note,
})
type Form = z.infer<typeof formSchema>

const form = useTemplateRef('form')
const state = ref<Form>({ step: 1, target: '', note: '' })
watch(
  () => props.targets,
  (targets) => {
    state.value.target = targets[0] ? keyOf(targets[0]) : ''
  },
  { immediate: true },
)
watch(
  () => clock.value?.current,
  (current) => {
    // Start from the next step, where a new event is most likely to go.
    state.value.step = Math.min((current ?? 0) + 1, clock.value?.length ?? 1)
  },
  { immediate: true },
)

function add(event: FormSubmitEvent<Form>): void {
  const target = props.targets.find((t) => keyOf(t) === event.data.target)
  if (!target) return
  gridStore.addTimedEvent({ step: event.data.step, note: event.data.note, target })
  state.value.note = ''
  // The emptied field is not an error until the next try.
  nextTick(() => form.value?.clear())
}
</script>
