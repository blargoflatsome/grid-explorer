<template>
  <UModal
    v-model:open="open"
    title="New one-off token"
    description="A marker for this grid only, such as a named NPC."
  >
    <template #body>
      <UForm :schema="customTokenSchema" :state="state" class="space-y-4" @submit="onSubmit">
        <CustomTokenFields v-model="state" autofocus />
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="open = false">Cancel</UButton>
          <UButton type="submit">Add token</UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { customTokenSchema, type CustomToken } from '#shared/schemas/grid'
import CustomTokenFields from './CustomTokenFields.vue'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ create: [fields: CustomToken] }>()

const state = ref<CustomToken>({ name: '', letters: '', color: '#7c3aed' })

watch(open, (value) => {
  if (value) state.value = { name: '', letters: '', color: '#7c3aed' }
})

function onSubmit(event: FormSubmitEvent<CustomToken>): void {
  emit('create', event.data)
  open.value = false
}
</script>
