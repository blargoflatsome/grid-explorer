<template>
  <section :aria-labelledby="headingId" class="border-default border-t pt-2">
    <component :is="`h${level}`" :id="headingId" class="text-base font-semibold">
      <button
        type="button"
        class="hover:bg-elevated focus-visible:outline-primary -mx-2 flex w-[calc(100%+1rem)] items-center gap-2 rounded-md px-2 py-1.5 text-left focus-visible:outline-2"
        :aria-expanded="open"
        :aria-controls="bodyId"
        @click="open = !open"
      >
        <UIcon
          name="i-lucide-chevron-right"
          class="text-muted size-4 shrink-0 transition-transform motion-reduce:transition-none"
          :class="open && 'rotate-90'"
          aria-hidden="true"
        />
        <span class="flex-1">{{ title }}</span>
        <UBadge v-if="badge !== undefined && badge !== 0" color="neutral" variant="soft" size="sm">
          {{ badge }}
        </UBadge>
      </button>
    </component>
    <div v-show="open" :id="bodyId" class="space-y-3 pt-2 pb-2">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
/**
 * A side panel section that opens and closes. Whether it is open is remembered by its heading id,
 * so it stays the same when another square or token is opened.
 */
const props = withDefaults(
  defineProps<{
    title: string
    headingId: string
    /** A count or short word shown on the heading, so a closed section still says what's in it. */
    badge?: number | string
    defaultOpen?: boolean
    level?: 2 | 3
  }>(),
  { badge: undefined, defaultOpen: false, level: 3 },
)

const open = useState(`panel-section:${props.headingId}`, () => props.defaultOpen)
const bodyId = `${props.headingId}-body`
</script>
