<script setup lang="ts">
/** Abre, descarta y puntúa un turno por autor. @author Sergio Vargas */
import { useVoteClock } from '../../runtime/countdown'
import type { RelayValue, RoundState } from '@doot-games/engine'
import { injectDootRoom } from '@doot-games/engine/vue'
import { OptionGrid } from '@doot-games/ui'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed, inject, ref, shallowRef, watch, type Ref } from 'vue'
import type { FilterTier } from '../../runtime/contentFilter'
import { finishTurn, publicTurn, votesFor, type Ballot, type Turn, type Voting } from './turns'

const props = defineProps<{ content: Voting; state: RoundState; inputs: Map<string, Ballot> }>()
const room = injectDootRoom()
const t = useDootText()
const filter = inject<Ref<FilterTier>>('dootContentFilter', ref('off'))
const turn = shallowRef(publicTurn(props.content, filter.value))
const showing = ref(false)
const voteSeconds = useVoteClock(() => showing.value && !turn.value?.outcome)
const votes = computed(() => turn.value ? votesFor(props.content, turn.value, props.inputs).size : 0)

/** Conserva en el canal de reconexión únicamente la tarjeta pública actual. */
function publish(value: Turn | null) {
  if (props.content.channel) room.publishExtra(props.content.channel, value as RelayValue)
  showing.value = !!value
}

/** Limpia la votación al cambiar de autor y devuelve el control al motor al terminar. */
function advance() {
  publish(null)
  turn.value = publicTurn(props.content, filter.value)
  if (!turn.value && room.host.can('lock')) {
    room.host.lock()
    room.host.reveal()
  }
}

/** Si nadie confirmó tres frases, no se espera una votación vacía. */
watch(() => props.state, state => {
  if (state === 'open' && props.content.ledger && !turn.value) advance()
}, { immediate: true })

/** Descarta también los votos recibidos si se decide pasar con las frases visibles. */
function skip() {
  if (!turn.value || turn.value.outcome) return
  finishTurn(props.content, turn.value, props.inputs, true)
  advance()
}

/** Cierra los puntos antes de mostrar la solución y los totales. */
function reveal() {
  if (!turn.value || !showing.value || turn.value.outcome) return
  const result = finishTurn(props.content, turn.value, props.inputs)
  if (!result) return
  turn.value = result
  publish(result)
}
</script>

<template>
  <section class="truth-stage" aria-live="polite">
    <template v-if="turn">
      <span class="kicker">{{ formatMessage(t('Turn {number} of {total}'), { number: turn.number, total: turn.total }) }}</span>
      <h1 class="author">{{ turn.author.name }}</h1>
      <template v-if="showing">
        <h2>{{ turn.outcome ? formatMessage(t('The lie was {letter}'), { letter: String.fromCharCode(65 + turn.outcome.lie) }) : content.prompt }}</h2>
        <OptionGrid :options="turn.items" disabled :revealed="!!turn.outcome" :correct="turn.outcome?.lie" :counts="turn.outcome?.counts" />
        <p v-if="turn.outcome" class="summary">
          {{ formatMessage(t('Correct guesses · {count}'), { count: turn.outcome.hits }) }}
          · {{ formatMessage(t('Fooled · {count}'), { count: turn.outcome.fooled }) }}
        </p>
        <p v-else>{{ formatMessage(t('Answers in · {count} of {total}'), { count: votes, total: Math.max(0, (content.voters?.length ?? 0) - 1) }) }}<span v-if="voteSeconds != null" class="mono" aria-live="off"> · {{ t('Suggested time') }} {{ voteSeconds }} s</span></p>
      </template>
      <p v-else>{{ t('Spot the lie for 1 point. As the author, earn 1 point for each wrong guess.') }}</p>
      <div v-if="!turn.outcome" class="actions">
        <button type="button" class="btn btn-ghost skip-trio" @click="skip">{{ t('Skip turn') }}</button>
        <button v-if="!showing" type="button" class="btn btn-primary btn-lg show-trio" @click="publish(turn)">{{ t('Show statements') }}</button>
        <button v-else type="button" class="btn btn-primary btn-lg reveal-lie" @click="reveal">{{ t('Reveal lie') }}</button>
      </div>
      <button v-else type="button" class="btn btn-primary btn-lg next-trio" @click="advance">{{ t('Next turn') }}</button>
    </template>
    <h2 v-else>{{ content.ledger?.revealed ? t('All turns complete!') : t('No statements to show this time.') }}</h2>
  </section>
</template>

<style scoped>
.truth-stage { width: min(100%, 960px); margin: auto; text-align: center; display: grid; gap: clamp(10px, 2vh, 22px); overflow-wrap: anywhere; }
.author { font-size: clamp(32px, 5vw, 70px); line-height: 1.05; }
p { font-size: clamp(18px, 1.6vw, 26px); max-width: 36em; margin: auto; }
.summary { font-weight: 900; }
.actions { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
.next-trio { justify-self: center; }
</style>
