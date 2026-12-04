<template>
  <UButton icon="i-lucide-upload" color="neutral" variant="outline" v-bind="$attrs" @click="pick">
    <slot />
  </UButton>
  <input
    ref="input"
    type="file"
    accept="application/json,.json"
    class="hidden"
    tabindex="-1"
    aria-hidden="true"
    @change="onChange"
  />
</template>

<script setup lang="ts">
/** A button that opens a JSON file and hands over what it holds. */
defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ load: [data: unknown]; error: [message: string] }>()

const input = useTemplateRef('input')

function pick(): void {
  input.value?.click()
}

async function onChange(): Promise<void> {
  const file = input.value?.files?.[0]
  if (!file) return
  try {
    emit('load', await readJsonFile(file))
  } catch (error) {
    emit('error', errorMessage(error))
  } finally {
    // The same file can be picked again.
    if (input.value) input.value.value = ''
  }
}
</script>
