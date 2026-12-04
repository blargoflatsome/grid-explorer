<template>
  <div role="status" aria-live="polite" class="mb-4 space-y-2 empty:hidden">
    <UAlert
      v-for="alert in shown"
      :key="alert.key"
      :color="alert.color"
      variant="subtle"
      :icon="alert.icon"
      :title="alert.title"
      :description="alert.description"
      close
      @update:open="dismiss(alert.key)"
    />
  </div>
</template>

<script setup lang="ts">
import { boxName, deadlineReached, timedEventsAt } from '#shared/utils/clock'
import { useTimedEvents } from '../composables/useTimedEvents'

/** What the party's square reminds you of at the end of the step the clock just left. */
export interface StepReminders {
  step: number
  square: string
  items: string[]
}

const props = defineProps<{ reminders?: StepReminders }>()

const gridStore = useGridStore()
const { targetName } = useTimedEvents()

interface ClockAlert {
  key: string
  color: 'error' | 'warning' | 'info'
  icon: string
  title: string
  description?: string
}

const alerts = computed<ClockAlert[]>(() => {
  const g = gridStore.grid
  if (!g) return []
  const { clock } = g
  const list: ClockAlert[] = []
  if (deadlineReached(clock) && clock.deadline) {
    list.push({
      key: `deadline-${clock.current}`,
      color: 'error',
      icon: 'i-lucide-alarm-clock',
      title: `${clock.deadline.label} has come`,
      description: clock.deadline.note || undefined,
    })
  }
  for (const event of timedEventsAt(g.timedEvents, clock.current)) {
    list.push({
      key: `${event.id}-${clock.current}`,
      color: 'warning',
      icon: 'i-lucide-hourglass',
      title: `${boxName(clock.current, clock)} · ${targetName(event.target)}`,
      description: event.note,
    })
  }
  const r = props.reminders
  if (r?.items.length) {
    list.push({
      key: `reminders-${r.step}-${r.square}`,
      color: 'info',
      icon: 'i-lucide-bell',
      title: `${r.step === 0 ? 'The start' : boxName(r.step, clock)} ended with the party on ${r.square}`,
      description: r.items.join(' · '),
    })
  }
  return list
})

// Dismissed alerts stay hidden until the clock moves.
const dismissed = ref(new Set<string>())
watch(
  () => gridStore.grid?.clock.current,
  () => {
    dismissed.value = new Set()
  },
)
const shown = computed(() => alerts.value.filter((a) => !dismissed.value.has(a.key)))

function dismiss(key: string): void {
  dismissed.value = new Set([...dismissed.value, key])
}
</script>
