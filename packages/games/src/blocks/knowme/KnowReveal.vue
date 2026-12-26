<script setup lang="ts">
/** Resultado individual sin identificar las predicciones de los demás. @author Sergio Vargas */
import { injectDootRoom } from '@doot-games/engine/vue'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { points, type KnowContent, type KnowInput, type KnowSummary } from './block'

defineProps<{ content: KnowContent; myInput?: KnowInput | null; reveal?: KnowSummary | null }>()
const room = injectDootRoom()
const t = useDootText()
</script>

<template>
  <section class="answer" aria-live="polite">
    <template v-if="content.focus && reveal && reveal.pick !== null">
      <small class="kicker">{{ formatMessage(t('Correct guesses · {count}'), { count: reveal.matches }) }}</small>
      <h2>{{ formatMessage(t('{name} chose {option}'), { name: content.focus.name, option: content.options[reveal.pick]?.label ?? '' }) }}</h2>
      <strong>+{{ points(reveal, content.focus.id === room.me.value.id, myInput) }} {{ t('points') }}</strong>
    </template>
    <h2 v-else>{{ t('No answer this time. No points.') }}</h2>
  </section>
</template>

<style scoped>
.answer { margin: auto; display: grid; text-align: center; gap: 16px; overflow-wrap: anywhere; }
h2 { font-size: clamp(24px, 6vw, 38px); }
strong { font-size: 1.5rem; }
</style>
