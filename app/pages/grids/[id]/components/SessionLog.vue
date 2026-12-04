<template>
  <USlideover
    v-model:open="open"
    title="Session log"
    :description="`Where everyone was at the end of each ${singular}, and the rolls made.`"
  >
    <template #body>
      <ol v-if="grid" class="space-y-6">
        <li v-for="entry in entries" :key="entry.step" class="space-y-2">
          <h3 class="text-lg font-semibold">
            {{ entry.name }}<span v-if="entry.now" class="text-muted font-normal"> (now)</span>
          </h3>
          <p v-if="!entry.positions.length" class="text-muted text-sm">No tokens.</p>
          <ul v-else class="text-sm">
            <li v-for="p in entry.positions" :key="p.tokenId">
              {{ p.name }}: {{ p.square }}<span v-if="p.hidden" class="text-muted"> (hidden)</span>
            </li>
          </ul>
          <ul v-if="entry.rolls.length" class="space-y-1 text-sm">
            <li v-for="roll in entry.rolls" :key="roll.at + roll.title">
              <span class="font-semibold">{{ roll.title }}</span>
              <span v-if="roll.square" class="text-muted"> · {{ roll.square }}</span
              >:
              {{ roll.result }}
            </li>
          </ul>
        </li>
      </ol>
    </template>
  </USlideover>
</template>

<script setup lang="ts">
import { boxName, logStep, singularUnit } from '#shared/utils/clock'
import { useTokens } from '../composables/useTokens'

const open = defineModel<boolean>('open', { required: true })

const gridStore = useGridStore()
const { tokenById } = useTokens()
const grid = computed(() => gridStore.grid)
const singular = computed(() => singularUnit(grid.value?.clock.unit ?? 'hours'))

/** The step in progress first, then each finished step, newest first. */
const entries = computed(() => {
  const g = grid.value
  if (!g) return []
  const name = (step: number) => (step === 0 ? 'Start' : boxName(step, g.clock))
  const now = logStep(
    g.clock.current,
    g.tokens,
    g.rolls,
    (t) => tokenById.value.get(t.id)?.name ?? t.id,
  )
  return [
    { ...now, name: name(now.step), now: true },
    ...[...g.log].reverse().map((e) => ({ ...e, name: name(e.step), now: false })),
  ]
})
</script>
