<template>
  <PanelSection
    title="Recent rolls"
    heading-id="roll-history-heading"
    :badge="rolls.length"
    :level="2"
    default-open
  >
    <p v-if="!rolls.length" class="text-muted text-sm">
      Rolls and story options you pick show here.
    </p>
    <ol v-else class="space-y-2 text-sm">
      <li v-for="roll in shown" :key="roll.at + roll.title" class="border-default border-b pb-2">
        <p>
          <span class="font-semibold">{{ roll.title }}</span>
          <span class="text-muted">
            · <time :datetime="roll.at">{{ formatTime(roll.at) }}</time><template
              v-if="roll.square"
            >
              · {{ roll.square }}</template
            >
          </span>
        </p>
        <p>{{ roll.result }}</p>
      </li>
    </ol>
    <UButton
      v-if="rolls.length > SHORT"
      color="neutral"
      variant="link"
      size="sm"
      :aria-expanded="showAll"
      @click="showAll = !showAll"
    >
      {{ showAll ? 'Show fewer' : `Show all ${rolls.length}` }}
    </UButton>
  </PanelSection>
</template>

<script setup lang="ts">
import type { RollRecord } from '#shared/schemas/grid'
import PanelSection from './PanelSection.vue'

const props = defineProps<{ rolls: RollRecord[] }>()

const SHORT = 5
const showAll = ref(false)

/** Newest first. */
const shown = computed(() => {
  const newest = [...props.rolls].reverse()
  return showAll.value ? newest : newest.slice(0, SHORT)
})
</script>
