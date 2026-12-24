<template>
  <header class="border-default bg-muted flex h-14 shrink-0 items-center gap-4 border-b px-4">
    <nav aria-label="Main" class="flex items-center gap-1">
      <ULink
        to="/"
        class="text-highlighted me-2 flex items-center gap-2 rounded-md font-semibold"
        :active-class="''"
      >
        <UIcon name="i-lucide-grid-3x3" class="text-primary size-5" aria-hidden="true" />
        Grid Explorer
      </ULink>
      <UButton
        v-for="link in LINKS"
        :key="link.to"
        :to="link.to"
        color="neutral"
        variant="ghost"
        size="sm"
        :aria-current="route.path === link.to ? 'page' : undefined"
        :class="route.path === link.to && 'text-highlighted bg-elevated'"
      >
        {{ link.label }}
      </UButton>
    </nav>

    <USeparator v-if="$slots.title" orientation="vertical" class="h-6" />
    <div v-if="$slots.title" class="min-w-0">
      <slot name="title" />
    </div>

    <div class="ms-auto flex items-center gap-2">
      <slot name="actions" />
      <UColorModeButton color="neutral" variant="ghost" />
    </div>
  </header>
</template>

<script setup lang="ts">
/** The bar at the top of every page: navigation, the page's title and its main actions. */
const route = useRoute()

const LINKS = [
  { label: 'Grids', to: '/' },
  { label: 'Library', to: '/library' },
]
</script>
