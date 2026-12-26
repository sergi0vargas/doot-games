<script setup lang="ts">
/** Voto individual y resultado del turno. El autor solo observa. @author Sergio Vargas */
import { injectDootRoom } from '@doot-games/engine/vue'
import { OptionGrid } from '@doot-games/ui'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed, ref, shallowRef, watch } from 'vue'
import { PASS, type Ballot, type Turn, type Voting } from './turns'

const props = defineProps<{ content: Voting }>()
const room = injectDootRoom()
const t = useDootText()
const turn = shallowRef<Turn>()
const choice = ref<number | null>(null)
const me = computed(() => room.me.value.id)
const author = computed(() => turn.value?.author.id === me.value)
const eligible = computed(() => props.content.voters?.includes(me.value))
/** Al reconectar solo es válido el voto del turno visible. */
const vote = computed(() => {
  const input = room.inputFor(room.round.value.index) as Ballot | undefined
  return input && input.turnId === turn.value?.turnId ? input : undefined
})
const canVote = computed(() => eligible.value && !author.value && !vote.value && !turn.value?.outcome)

/** Descarta la selección local al cambiar de turno, incluso si se repite el autor. */
watch(() => props.content.channel, (channel, _, cleanup) => {
  turn.value = undefined
  if (!channel) return
  cleanup(room.onExtra(channel, value => {
    const next = value as Turn | null
    if (next?.turnId !== turn.value?.turnId) choice.value = null
    turn.value = next ?? undefined
  }))
}, { immediate: true })

/** Envía la opción o el pase con el identificador que verifica el anfitrión. */
function confirm(value: number | null) {
  if (!turn.value || !canVote.value || value === null) return
  room.submit({ turnId: turn.value.turnId, choice: value })
}
</script>

<template>
  <section class="lie-vote" aria-live="polite">
    <template v-if="turn">
      <h2>{{ turn.author.name }}</h2>
      <strong>{{ turn.outcome ? formatMessage(t('The lie was {letter}'), { letter: String.fromCharCode(65 + turn.outcome.lie) }) : content.prompt }}</strong>
      <OptionGrid :options="turn.items" :disabled="!canVote" :selected="vote?.choice ?? choice" :revealed="!!turn.outcome"
        :correct="turn.outcome?.lie" :counts="turn.outcome?.counts" @select="choice = $event" />
      <p v-if="turn.outcome && author">{{ formatMessage(t('Fooled · {count}'), { count: turn.outcome.fooled }) }} (+{{ turn.outcome.fooled }})</p>
      <p v-else-if="author">{{ t('Your turn! Keep a straight face while the others vote.') }}</p>
      <p v-else-if="vote?.choice === PASS">{{ t('You passed this turn.') }}</p>
      <p v-else-if="turn.outcome && vote">{{ vote.choice === turn.outcome.lie ? t('You guessed it! +1 point') : t('No point this time.') }}</p>
      <p v-else-if="vote">{{ t('Locked in') }}</p>
      <template v-else-if="canVote">
        <button type="button" class="btn btn-primary btn-lg cast-vote" :disabled="choice === null" @click="confirm(choice)">{{ t('Lock it in') }}</button>
        <button type="button" class="btn btn-ghost pass-vote" @click="confirm(PASS)">{{ t('Pass (no penalty)') }}</button>
      </template>
    </template>
    <p v-else>{{ t('Watch the big screen') }}</p>
  </section>
</template>

<style scoped>
.lie-vote { display: grid; text-align: center; gap: 12px; overflow-wrap: anywhere; }
p { font-weight: 800; }
</style>
