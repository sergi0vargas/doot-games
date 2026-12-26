<script setup lang="ts">
/** Comparte el resultado de la sala y del celular sin mostrar papeletas. @author Sergio Vargas */
import type { RoundState } from '@doot-games/engine'
import { Icon } from '@doot-games/ui'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed } from 'vue'
import { tally, type AwardContent, type AwardInput, type AwardSummary } from './block'

const props = defineProps<{
  content: AwardContent; inputs?: Map<string, AwardInput>; state?: RoundState
  reveal?: AwardSummary | null; myInput?: AwardInput | null
}>()
const t = useDootText()
/** El anfitrión espera a revelar. Los celulares reciben solo el recuento publicado. */
const result = computed(() => props.inputs
  ? props.state === 'reveal' ? tally(props.content, props.inputs) : null
  : props.reveal)
const top = computed(() => result.value?.tallies[0]?.votes)
</script>

<template>
  <section class="award-stage" aria-live="polite">
    <Icon name="crown" :size="48" class="seal" />
    <small v-if="!inputs" class="kicker">{{ content.subject }}</small>
    <template v-if="!result">
      <h2>{{ t('Vote for someone else or pass.') }}</h2>
      <p>{{ t('Only vote totals will be shown.') }}</p>
    </template>
    <h2 v-else-if="!top" class="no-award">{{ t('No votes this round. The award stays on the shelf.') }}</h2>
    <template v-else>
      <h2>{{ t(result.tallies[1]?.votes === top ? 'Shared award' : 'And the award goes to…') }}</h2>
      <ul>
        <li v-for="person in result.tallies" :key="person.id" :class="{ winner: person.votes === top }">
          <b>{{ person.name }}</b>
          <span>{{ person.votes === 1 ? t('1 vote received') : formatMessage(t('{count} votes received'), { count: person.votes }) }}</span>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.award-stage { width: 100%; display: grid; gap: 14px; text-align: center; overflow-wrap: anywhere; }
.seal { margin: auto; color: #ffbe35; filter: drop-shadow(0 3px 0 #853c29); }
h2 { font-size: clamp(24px, 2.7vw, 44px); line-height: 1.1; }
p, li { font-size: clamp(16px, 1.5vw, 26px); }
ul { display: grid; gap: 8px; padding: 0; margin: 0; max-height: 42vh; overflow: auto; }
li { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 16px; border-radius: 14px; text-align: left; }
.winner { background: linear-gradient(110deg,#ffc34d,#fff2ad); color: #461933; }
.winner b { font-size: 1.35em; }
span { flex-shrink: 0; font-weight: 700; }
</style>
