<template>
  <UPopover v-if="editable" v-model:open="open">
    <UButton icon="i-lucide-footprints" color="neutral" variant="outline">
      Tracking DC {{ settings.dc }}
    </UButton>
    <template #content>
      <UForm
        :schema="trackingSettingsSchema"
        :state="state"
        class="w-72 space-y-3 p-4"
        @submit="save"
      >
        <h2 class="text-lg font-semibold">Tracking check</h2>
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
  </UPopover>
  <p v-else class="text-muted flex items-center gap-1 text-sm">
    <UIcon name="i-lucide-footprints" aria-hidden="true" />
    Tracking DC {{ settings.dc }}
  </p>
</template>

<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { trackingSettingsSchema, type TrackingSettings } from '#shared/schemas/grid'
import { tierRanges } from '#shared/utils/tracking'

const props = defineProps<{ settings: TrackingSettings; editable: boolean }>()

const gridStore = useGridStore()
const open = ref(false)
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
