<script setup lang="ts">
/** Pista actual y elección confirmada, recuperables al reconectar el celular. @author Sergio Vargas */
import { injectDootRoom } from '@doot-games/engine/vue'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed, ref, shallowRef, watch } from 'vue'
import type { Guess, Reading, Scene } from './block'

const props = defineProps<{ content: Reading }>()
const t = useDootText()
const room = injectDootRoom()
const scene = shallowRef<Scene>()
const choice = ref<string | null>(null)
const me = computed(() => room.me.value.id)
const others = computed(() => props.content.people?.filter(p => p.id !== me.value))
const own = computed(() => room.ownOptionsFor(room.round.value.index))
const author = computed(() => !!scene.value && own.value?.includes(scene.value.id))
const eligible = computed(() => props.content.people?.some(p => p.id === me.value))
/** Un voto de la pista anterior no bloquea esta aunque el texto sea idéntico. */
const vote = computed(() => {
  const input = room.inputFor(room.round.value.index) as Guess | undefined
  return input && input.id === scene.value?.id ? input : undefined
})

/** Solo se escucha el canal de esta lectura. El servidor conserva su última pista. */
watch(() => props.content.channel, (channel, _, cleanup) => {
  scene.value = undefined
  if (!channel) return
  cleanup(room.onExtra(channel, value => {
    const next = value as Scene | null
    if (next?.id !== scene.value?.id) choice.value = null
    scene.value = next ?? undefined
  }))
}, { immediate: true })

/** Espera la identificación privada del autor antes de habilitar el envío. */
function confirm() {
  if (!scene.value || scene.value.author || choice.value === null || !own.value || author.value || vote.value || !eligible.value) return
  room.submit({ id: scene.value.id, choice: choice.value })
}
</script>

<template>
  <section class="detective" aria-live="polite">
    <small class="kicker">{{ content.prompt }}</small>
    <p v-if="!scene">{{ room.round.value.state === 'reveal' ? t('Reading finished') : t('Waiting for the next story…') }}</p>
    <template v-else>
      <b v-if="content.topic">{{ content.topic }}</b>
      <blockquote>{{ scene.text }}</blockquote>
      <template v-if="scene.author">
        <h2 class="byline">{{ formatMessage(t('Written by {name}'), { name: scene.author.name }) }}</h2>
        <strong v-if="vote?.choice === scene.author.id">{{ t('You guessed it! +1 point') }}</strong>
        <p v-else-if="vote?.choice">{{ t('No point this time.') }}</p>
      </template>
      <p v-else-if="!eligible || !own">{{ t('Watch the big screen') }}</p>
      <p v-else-if="author" class="own-story">{{ t('This one is yours! Keep a straight face.') }}</p>
      <p v-else-if="vote" class="voted">{{ vote.choice ? t('Locked in') : t('You passed this turn.') }}</p>
      <template v-else>
        <button v-for="person in others" :key="person.id" class="btn btn-ghost suspect" type="button"
          :aria-pressed="choice === person.id" @click="choice = person.id">{{ person.name }}</button>
        <button class="btn btn-ghost pass" type="button" :aria-pressed="choice === ''" @click="choice = ''">{{ t('Skip') }}</button>
        <button class="btn btn-primary send-guess" type="button" :disabled="choice === null" @click="confirm">{{ t('Lock it in') }}</button>
      </template>
    </template>
  </section>
</template>

<style scoped>
.detective { display: grid; gap: 12px; overflow-wrap: anywhere; text-align: center; }
blockquote { margin: 8px 0; padding: 20px; color: #113949; background: #fff6d8; border-radius: 6px 6px 24px; box-shadow: 0 5px #d4a44b; font-size: 1.35rem; font-weight: 800; }
p, strong { font-size: 1.2rem; font-weight: 700; }
button { white-space: normal; min-height: 46px; }
button[aria-pressed=true] { color: #123949; background: #99eedb; outline: 2px solid currentColor; }
</style>
