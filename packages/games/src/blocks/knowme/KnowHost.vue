<script setup lang="ts">
/** Oculta elecciones y conteos hasta que el anfitrión revele la respuesta. @author Sergio Vargas */
import type { RoundState } from '@doot-games/engine'
import { OptionGrid } from '@doot-games/ui'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed } from 'vue'
import { outcome, type KnowContent, type KnowInput } from './block'

const props = defineProps<{ content: KnowContent; inputs: Map<string, KnowInput>; state: RoundState }>()
const t = useDootText()
const result = computed(() => props.state === 'reveal' ? outcome(props.content, props.inputs) : null)
</script>

<template>
  <section class="guesses" aria-live="polite">
    <h2 v-if="!content.focus">{{ t('Waiting for a player') }}</h2>
    <h2 v-else-if="!result">{{ formatMessage(t('What will {name} choose?'), { name: content.focus.name }) }}</h2>
    <h2 v-else-if="result.pick === null">{{ t('No answer this time. No points.') }}</h2>
    <h2 v-else>{{ formatMessage(t('{name} chose {option}'), { name: content.focus.name, option: content.options[result.pick]?.label ?? '' }) }}</h2>
    <OptionGrid :options="content.options" disabled :revealed="!!result"
      :correct="result?.pick" :counts="result?.pick != null ? result.counts : null" />
    <p v-if="result?.pick != null">{{ formatMessage(t('Correct guesses · {count}'), { count: result.matches }) }}</p>
    <p v-else-if="!result">{{ t('Guess right for 100 points. If someone guesses you, you get 100 too.') }}</p>
  </section>
</template>

<style scoped>
.guesses { display: grid; gap: 18px; width: 100%; overflow-wrap: anywhere; }
h2 { font-size: clamp(24px, 2.6vw, 42px); line-height: 1.12; }
p { font-weight: 700; font-size: clamp(16px, 1.4vw, 24px); }
</style>
