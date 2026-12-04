<template>
  <section aria-labelledby="token-bar-heading" class="mb-4 flex flex-wrap items-center gap-2">
    <h2 id="token-bar-heading" class="mr-1 font-semibold">Tokens</h2>
    <p v-if="!tokens.length" class="text-muted text-sm">None yet.</p>
    <ul v-else class="flex flex-wrap gap-2">
      <li v-for="t in tokens" :key="t.token.id">
        <UButton
          color="neutral"
          :variant="t.token.id === selectedId ? 'solid' : 'outline'"
          size="sm"
          :aria-pressed="t.token.id === selectedId"
          @click="emit('select', t.token.id === selectedId ? undefined : t.token.id)"
        >
          <TokenSwatch :letters="t.letters" :color="t.color" :text-color="t.textColor" />
          {{ t.name }}
          <span class="text-muted"
            >({{ t.token.square }}<template v-if="t.token.hidden">, hidden</template>)</span
          >
        </UButton>
      </li>
    </ul>
    <UDropdownMenu :items="addItems">
      <UButton icon="i-lucide-plus" color="neutral" variant="outline" size="sm">Add token</UButton>
    </UDropdownMenu>
    <p class="sr-only" role="status">{{ message }}</p>

    <CustomTokenModal v-model:open="customOpen" @create="addCustom" />
  </section>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { CustomToken, Token } from '#shared/schemas/grid'
import { useTokens } from '../composables/useTokens'
import CustomTokenModal from './CustomTokenModal.vue'
import TokenSwatch from './TokenSwatch.vue'

const props = defineProps<{
  selectedId?: string
  /** Where a new token goes: the open square, else A1. */
  targetSquare: string
}>()
const emit = defineEmits<{ select: [id: string | undefined] }>()

const gridStore = useGridStore()
const library = useLibraryStore()
const { tokens, tokenById } = useTokens()

const message = ref('')
const customOpen = ref(false)

function placed(token: Token | undefined): void {
  if (!token) return
  const name = tokenById.value.get(token.id)?.name ?? 'Token'
  message.value = `${name} placed on ${token.square}. Click a square to move it.`
  emit('select', token.id)
}

const addItems = computed<DropdownMenuItem[][]>(() => {
  const placedCount = (typeId: string) =>
    tokens.value.filter((t) => t.token.typeId === typeId).length
  return [
    [
      {
        label: 'Party',
        icon: 'i-lucide-users',
        disabled: tokens.value.some((t) => t.token.kind === 'party'),
        onSelect: () => placed(gridStore.placeParty(props.targetSquare)),
      },
    ],
    library.monsters.map((type) => {
      const count = placedCount(type.id)
      return {
        label: `${type.name} (${count} of ${type.maxCount} placed)`,
        icon: 'i-lucide-paw-print',
        disabled: count >= type.maxCount,
        onSelect: () => placed(gridStore.placeMonster(type.id, props.targetSquare)),
      }
    }),
    [
      {
        label: 'One-off token…',
        icon: 'i-lucide-user-plus',
        onSelect: () => {
          customOpen.value = true
        },
      },
    ],
  ]
})

function addCustom(fields: CustomToken): void {
  placed(gridStore.placeCustom(fields, props.targetSquare))
}
</script>
