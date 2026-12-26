<script setup lang="ts">
/** Conteos comunes al revelar y comentario personal en el celular. @author Sergio Vargas */
import type { RoundState } from '@doot-games/engine'
import { OptionGrid } from '@doot-games/ui'
import { useDootText, formatMessage } from '@doot-games/ui/locale'
import { computed } from 'vue'
import type { DnaContent, DnaInput } from './block'
import { countsFor, validChoice } from './matches'

const props = defineProps<{
  content: DnaContent; inputs?: Map<string, DnaInput>; state?: RoundState
  myInput?: DnaInput | null; reveal?: { counts: number[] } | null
}>()
const t = useDootText()
/** Mientras se vota, el anfitrión muestra únicamente las opciones. */
const counts = computed(() => props.inputs
  ? props.state === 'reveal' ? countsFor(props.content, props.inputs) : null
  : props.reveal?.counts)
const selected = computed(() => validChoice(props.content, props.myInput?.choice) ? props.myInput.choice : null)
/** Distingue consenso, una elección única y un turno sin respuesta. */
const message = computed(() => {
  if (!counts.value) return t('Pick your own favorite.')
  const total = counts.value.reduce((a, b) => a + b, 0)
  if (!total) return t('No answers this round.')
  if (!props.inputs) {
    if (selected.value === null) return t('This question will not count for you.')
    const others = (counts.value[selected.value] ?? 1) - 1
    if (!others) return t('Only you picked this one!')
    if (others === 1) return t('One other person picked the same answer!')
    return formatMessage(t('{count} others picked the same answer!'), { count: others })
  }
  if (total > 1 && counts.value.includes(total)) return t('Everyone who answered agreed!')
  return formatMessage(t('Answers this round · {count}'), { count: total })
})
</script>

<template>
  <section class="dna-stage" aria-live="polite">
    <small v-if="!inputs" class="kicker">{{ content.subject }}</small>
    <h2>{{ message }}</h2>
    <OptionGrid :options="content.options" disabled :counts="counts" :selected="selected" />
  </section>
</template>

<style scoped>
.dna-stage { width: 100%; display: grid; gap: 18px; overflow-wrap: anywhere; }
h2 { font-size: clamp(23px, 2.5vw, 38px); line-height: 1.1; }
</style>
