<template>
  <div role="group" aria-label="Starting setup" class="flex gap-1">
    <UTooltip
      v-if="editable"
      text="Remembers where every token is, its trail and the clock, to come back to later."
    >
      <UButton icon="i-lucide-flag" color="neutral" variant="outline" @click="save">
        Save as starting setup
      </UButton>
    </UTooltip>
    <UTooltip :text="start ? `Saved ${formatDateTime(start.savedAt)}` : 'No starting setup yet'">
      <UButton
        icon="i-lucide-rotate-ccw"
        color="neutral"
        variant="outline"
        :disabled="!start"
        @click="confirming = true"
      >
        Reset to start
      </UButton>
    </UTooltip>

    <UModal
      v-model:open="confirming"
      title="Reset to the starting setup?"
      description="Tokens, their trails and the clock go back to where they were when the starting setup was saved. Squares, drawings and notes stay as they are. Undo can bring the session back."
    >
      <template #body>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="confirming = false">Cancel</UButton>
          <UButton color="warning" @click="reset">Reset to start</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import type { StartSetup } from '#shared/schemas/grid'

/** Save as starting setup and Reset to start, in the map toolbar. */
defineProps<{ start: StartSetup | undefined; editable: boolean }>()
const emit = defineEmits<{ reset: [] }>()

const gridStore = useGridStore()
const toast = useToast()
const confirming = ref(false)

function save(): void {
  gridStore.saveStartingSetup()
  toast.add({ title: 'Starting setup saved', icon: 'i-lucide-flag', color: 'success' })
}

function reset(): void {
  confirming.value = false
  if (gridStore.resetToStart()) {
    toast.add({ title: 'Back at the starting setup', icon: 'i-lucide-rotate-ccw' })
    emit('reset')
  }
}
</script>
