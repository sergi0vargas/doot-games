<script setup lang="ts">
import { familySession } from '@doot-games/games/catalog'
import { useDootText } from '@doot-games/ui/locale'

/** Traducción de la interfaz. @author Sergio Vargas */
const dootText = useDootText()
const route = useRoute()
const family = computed(() => route.query.category === 'family')

// Hosts a SESSION (several games back to back in one room). This explicit route
// takes precedence over /host/[plugin] so "session" is never treated as a game id.
useDootSeo({ title: 'Host a session', description: 'Play a night of Doot games back to back in one room.' })
</script>

<template>
  <ClientOnly>
    <SessionHostRoom :key="String(family)" :game-ids="family ? familySession : undefined" />
    <template #fallback>
      <div class="boot">{{ dootText('Setting up the session…') }}</div>
    </template>
  </ClientOnly>
</template>

<style scoped>
.boot {
  display: grid;
  place-items: center;
  min-height: 100vh;
  color: var(--ink-soft);
}
</style>
