<template>
  <UModal
    v-model:open="open"
    title="Tracking check"
    description="The DC for tracking checks on this grid, and how far below it counts as a near miss."
  >
    <template #body>
      <UForm :schema="trackingSettingsSchema" :state="state" class="space-y-3" @submit="save">
        <div class="grid grid-cols-2 gap-3">
          <UFormField label="DC" name="dc">
            <UInputNumber v-model="state.dc" :min="1" :max="40" class="w-full" />
          </UFormField>
          <UFormField label="Near miss" name="nearMissWidth" help="How far below the DC.">
            <UInputNumber v-model="state.nearMissWidth" :min="0" :max="20" class="w-full" />
          </UFormField>
        </div>
        <p class="text-muted text-sm">
          Success {{ ranges.success }}, near miss {{ ranges.nearMiss }}, failure
          {{ ranges.failure }}.
        </p>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="open = false">Cancel</UButton>
          <UButton type="submit">Save</UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { trackingSettingsSchema, type TrackingSettings } from '#shared/schemas/grid'
import { tierRanges } from '#shared/utils/tracking'

const props = defineProps<{ settings: TrackingSettings }>()
const open = defineModel<boolean>('open', { default: false })

const gridStore = useGridStore()
const state = ref<TrackingSettings>({ ...props.settings })
watch(open, (isOpen) => {
  if (isOpen) state.value = { ...props.settings }
})
const ranges = computed(() => tierRanges(state.value))

function save(event: FormSubmitEvent<TrackingSettings>): void {
  gridStore.setTracking(event.data)
  open.value = false
}
</script>
