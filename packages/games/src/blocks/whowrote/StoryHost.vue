<script setup lang="ts">
/** Control de lectura, moderación local y revelación de una sola pista. @author Sergio Vargas */
import { useVoteClock } from '../../runtime/countdown'
import type { RelayValue, RoundState } from '@doot-games/engine'
import { injectDootRoom } from '@doot-games/engine/vue'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed, inject, onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'
import { maskText, type FilterTier } from '../../runtime/contentFilter'
import { guessesFor, settleStory, type Guess, type Reading, type Scene } from './block'

const props = defineProps<{ content: Reading; state: RoundState; inputs: Map<string, Guess> }>()
const room = injectDootRoom()
const t = useDootText()
const filter = inject<Ref<FilterTier>>('dootContentFilter', ref('off'))
const queue = props.content.backstage
const current = shallowRef(queue?.stories[0])
const scene = shallowRef<Scene>()
const voteSeconds = useVoteClock(() => !!scene.value && !scene.value.author)
const blocked = ref(false)
let preview: Window | null = null
const votes = computed(() => current.value ? guessesFor(props.content, current.value, props.inputs).size : 0)

/** Cierra la revisión al cambiar de historia o abandonar la página. */
function closePreview() {
  preview?.close()
  preview = null
  blocked.value = false
}
onUnmounted(closePreview)

/** Presenta el texto como texto plano en otra ventana, fuera de la pestaña del juego. */
function review() {
  closePreview()
  preview = window.open('', '_blank', 'popup,width=460,height=380')
  if (!preview) { blocked.value = true; return }
  const doc = preview.document
  doc.title = t('Review story')
  doc.body.style.cssText = 'background:#fff7da;color:#152e42;font:22px/1.45 system-ui;padding:24px;overflow-wrap:anywhere'
  const heading = doc.createElement('strong')
  heading.textContent = doc.title
  const story = doc.createElement('p')
  story.textContent = current.value?.text ?? ''
  doc.body.append(heading, story)
}

/** Únicamente la pista aprobada llega a los celulares. */
function publish(value: Scene | null) {
  scene.value = value ?? undefined
  if (props.content.channel) room.publishExtra(props.content.channel, value as RelayValue)
}

/** La pantalla de espera no incluye el siguiente texto. */
function advance() {
  closePreview()
  current.value = queue?.stories[0]
  publish(null)
  if (!current.value && room.host.can('lock')) {
    room.host.lock()
    room.host.reveal()
  }
}

/** Si todos pasaron, el anfitrión puede continuar sin abrir votaciones vacías. */
watch(() => props.state, state => {
  if (state === 'open' && queue && !current.value) advance()
}, { immediate: true })

/** Descarta la entrada privada sin publicar ni atribuirla. */
function skip() {
  if (scene.value || !queue) return
  queue.stories.shift()
  advance()
}

/** Abre la decisión con el filtro de texto configurado en la sala. */
function show() {
  if (!current.value || !queue || scene.value) return
  closePreview()
  publish({ id: current.value.id, text: maskText(current.value.text, filter.value), number: queue.revealed + 1 })
}

/** El recuento se cierra antes de que los jugadores conozcan la solución. */
function reveal() {
  if (!current.value || !scene.value || scene.value.author) return
  const hits = settleStory(props.content, current.value, props.inputs)
  publish({ ...scene.value, author: current.value.author, hits })
}
</script>

<template>
  <section class="reading" aria-live="polite">
    <h1>{{ content.prompt }}</h1>
    <p v-if="current && content.topic">{{ content.topic }}</p>
    <template v-if="!current">
      <p class="done">{{ queue?.revealed ? t('All stories revealed!') : t('No stories to show this time.') }}</p>
    </template>
    <template v-else-if="!scene">
      <div class="note sealed">
        <span class="kicker">{{ t('Ready to read') }}</span>
        <b>{{ formatMessage(t('Stories left · {count}'), { count: queue?.stories.length ?? 0 }) }}</b>
        <p>{{ t('Review opens in a separate window. Share only the game tab.') }}</p>
      </div>
      <div class="actions">
        <button type="button" class="btn btn-ghost review" @click="review">{{ t('Review story') }}</button>
        <button type="button" class="btn btn-ghost omit" @click="skip">{{ t('Skip story') }}</button>
        <button type="button" class="btn btn-primary btn-lg show-story" @click="show">{{ t('Show story') }}</button>
      </div>
      <p v-if="blocked" role="alert">{{ t('Allow pop-ups to review the story in another window.') }}</p>
    </template>
    <template v-else>
      <div class="note">
        <span class="kicker">{{ formatMessage(t('Story {number}'), { number: scene.number }) }}</span>
        <blockquote>{{ scene.text }}</blockquote>
      </div>
      <template v-if="!scene.author">
        <p>{{ formatMessage(t('Answers in · {count} of {total}'), { count: votes, total: Math.max(0, (content.people?.length ?? 0) - 1) }) }}<span v-if="voteSeconds != null" class="mono" aria-live="off"> · {{ t('Suggested time') }} {{ voteSeconds }} s</span></p>
        <button type="button" class="btn btn-primary btn-lg unmask" @click="reveal">{{ t('Reveal author') }}</button>
      </template>
      <template v-else>
        <b class="byline">{{ formatMessage(t('Written by {name}'), { name: scene.author.name }) }}</b>
        <p>{{ formatMessage(t('Correct guesses · {count}'), { count: scene.hits ?? 0 }) }}</p>
        <button type="button" class="btn btn-primary btn-lg continue-story" @click="advance">
          {{ queue?.stories.length ? t('Next story') : t('Finish reading') }}
        </button>
      </template>
    </template>
  </section>
</template>

<style scoped>
.reading { display: grid; gap: clamp(12px, 2.4vh, 26px); width: min(100%, 900px); margin: auto; text-align: center; justify-items: center; overflow-wrap: anywhere; }
h1 { font-size: clamp(30px, 4vw, 68px); line-height: 1.08; }
.note { position: relative; display: grid; gap: 14px; width: 96%; padding: 36px clamp(16px, 4vw, 52px); border-radius: 8px 8px 36px 8px;
  background: repeating-linear-gradient(#fff6d8 0 35px, #e4dbbd 35px 36px); color: #113949; box-shadow: 0 6px 0 #d4a44b, 0 13px 0 #143b47; margin: 10px 0 16px; }
.note::before { content:''; position: absolute; left: calc(50% - 60px); top: -12px; width: 120px; height: 28px; background: #59cfbcba; transform: rotate(-3deg); }
.kicker { color: #88401e; }
blockquote, .note b, .byline { margin: 0; font-size: clamp(23px, 2.6vw, 43px); font-weight: 800; line-height: 1.2; }
p { font-size: clamp(17px, 1.5vw, 26px); font-weight: 600; margin: 0; }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
</style>
