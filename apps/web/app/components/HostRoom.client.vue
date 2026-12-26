<script setup lang="ts">
import { useDootText } from '@doot-games/ui/locale'

/** Traducción de la interfaz. @author Sergio Vargas */
const dootText = useDootText()

/**
 * Hosts a game on the big screen. Client-only (it opens a CLASP connection):
 * it creates a room, loads the plugin's default composition (publishing a
 * redacted config), provides the room, and renders the game's Host view, the
 * generic block renderer, or the plugin's own override.
 */
import { colombiaGames, colombiaGame, drawColombia, defaultQuizSize, type ColombiaLevel } from '../utils/trivia-colombia'
import { builtinGame } from '../i18n'
import { createClaspRelay } from '@doot-games/engine'
import { provideDootRoom, useDootRoom } from '@doot-games/engine/vue'
import { GameHost, getPlugin, inlineDecks, poolRowsFor } from '@doot-games/games'
import { DootLogo, Stage } from '@doot-games/ui'
import { computed, onScopeDispose, provide, reactive, ref, watch } from 'vue'

import type { GameComposition } from '@doot-games/sdk'

const props = defineProps<{
  pluginId: string
  /** An explicit composition to host (a saved game); falls back to the draft, then the default deck. */
  config?: GameComposition
  /** Theme to host under; falls back to the global theme selection. */
  themeId?: string
  /** The saved game's id, present only when hosting a stored game (not a template).
   *  Used to record a play (durable historical stat) when the room actually starts. */
  gameId?: string
}>()
const { $language } = useNuxtApp()
const language = $language.value
const runtime = useRuntimeConfig()

const plugin = getPlugin(props.pluginId)
if (!plugin) throw createError({ statusCode: 404, statusMessage: `Unknown game type: ${props.pluginId}` })
// A definitely-defined alias so the load()/resolveConfig() closures keep the
// narrowing (control-flow narrowing of `plugin` doesn't extend into closures).
const game = plugin

const themeState = useState<string>('doot-theme', () => 'doot')
// A per-tab host identity that survives a reload, so the host resumes the same room
// instead of stranding players on a regenerated code. The context is the game being
// hosted, so opening a DIFFERENT game starts a fresh room (no inherited roster); a
// refresh of THIS game resumes it. See useHostSession.
// An editor hand-off (`?draft=1`) is a different game from the stock type, so it gets
// its own room + lobby memory: sharing one would resume one's run inside the other.
const draft = useGameDraft()
const query = useRoute().query
const fromDraft = query.draft === '1' && draft.value?.pluginId === props.pluginId ? draft.value : null
const quizSeed = !props.config ? fromDraft?.colombiaSeed : undefined
const supportsQuiz = !!quizSeed || (!props.config && !fromDraft && colombiaGames.includes(props.pluginId))
const dedicated = supportsQuiz && (!!quizSeed || query.trivia === 'colombia')
const sessionContext = props.gameId
  ? 'g:' + props.gameId
  : dedicated ? 'colombia:' + (quizSeed ?? props.pluginId) : (query.draft === '1' ? 'd:' : 'p:') + props.pluginId
const { room: roomCode, token: hostToken, lobby: savedLobby } = useHostSession({ context: sessionContext })
const relay = createClaspRelay(runtime.public.relayUrl as string, { name: 'doot-host' }, { assets: createEphemeralAssets(roomCode) })
const room = useDootRoom({ relay, room: roomCode, role: 'host', hostToken, nameFilter: playerNameFilter })
// Close the socket (and stop the reconnect supervisor) when this host unmounts.
onScopeDispose(() => relay.close())
provideDootRoom(room)
// If the engine regenerates the code (a genuine collision on a fresh host), persist the
// settled code so a later reload resumes the right room.
watch(() => room.code.value, (c) => persistHostRoom(sessionContext, c))

// Precedence: an explicit config (a saved game) > the editor draft (if it's for
// this game type) > a fresh pool sample (replayable flagships) > the default deck.
// Only an explicit editor hand-off (`?draft=1`, which a host-tab reload keeps) reads
// the draft. The draft is never cleared, so without the flag every later "Host now"
// for this game type in the tab hosted the last edit instead of the stock game.
// Theme precedence: a saved game's theme > the draft's theme (survives a host-tab
// reload via the persisted draft) > the global selection.
const themeId = props.themeId ?? fromDraft?.themeId ?? themeState.value
themeState.value = themeId // adopt it for the whole host shell

// Lobby controls (timers, content filter, player cap) and the LoadedGame assembly
// are shared with the session host so the two can't drift (see useHostedGame).
const hosted = useHostedGame(room, { roomCode, savedLobby })
const { timersOff, contentFilter } = hosted

// A creator's attached content deck (a saved pool game carries it under the reserved
// `pool` key in config.decks). `inlineDecks` unwraps it to a Deck; a `{ref}` is already
// resolved to inline server-side on the play read, and a dropped/unreadable ref is absent.
// An editor hand-off (`?draft=1`) carries its decks already resolved, so read it too.
const poolDeckInline = game.contentPool ? inlineDecks((props.config ?? fromDraft?.config)?.decks)['pool'] : undefined

// For a pooled flagship, let the host pick the round count from the lobby. True for a
// fresh-hosted flagship, OR a saved game that attaches a creator pool deck (so the
// slider re-samples their deck). Provided to the GameHost lobby. Null otherwise.
const usesPool = (!props.config && !fromDraft && !!game.buildConfig) || (!!poolDeckInline && !!game.buildConfig)
// Solo se filtra el banco integrado. Las ediciones y los mazos conservan sus rondas.
const picker = useCategoryRounds(usesPool && !poolDeckInline ? [game] : [], sessionContext, savedLobby)[game.manifest.id]
const roundConfig =
  usesPool && !picker && game.roundOptions ? reactive({ ...game.roundOptions, value: game.roundOptions.default }) : null
// When a creator pool deck is attached, clamp the slider's ceiling (and starting value) to
// the number of USABLE rows, so the host can't ask for more rounds than there is content.
// buildConfig already clamps internally; this just makes the slider tell the truth. Kept at
// least `min` so the control still renders for a small deck.
if (roundConfig && game.contentPool && poolDeckInline) {
  const available = poolRowsFor(game.contentPool, poolDeckInline).length
  roundConfig.max = Math.max(roundConfig.min, Math.min(roundConfig.max, available))
  roundConfig.value = Math.min(roundConfig.value, roundConfig.max)
}
provide('dootRoundConfig', roundConfig)

// Restore the round count from a prior load of THIS context BEFORE the first load()
// (useHostedGame restores timers + filter), so a reload rebuilds the identical config
// and the engine can resume the running game instead of resetting.
if (dedicated && roundConfig) roundConfig.value = Math.min(defaultQuizSize, roundConfig.max)
if (savedLobby && roundConfig && typeof savedLobby.roundCount === 'number') {
  roundConfig.value = Math.min(Math.max(savedLobby.roundCount, roundConfig.min), roundConfig.max)
}

const level = ref<ColombiaLevel | 'off'>(supportsQuiz ? savedLobby?.colombiaLevel ?? (dedicated ? 'mixed' : 'off') : 'off')
const quizCount = ref(savedLobby?.roundCount || defaultQuizSize)
const size = computed(() => picker?.selection.rounds ?? roundConfig?.value ?? (level.value !== 'off' ? quizCount.value : 0))
let roundOffset = savedLobby?.roundOffset ?? 0

if (roundConfig && supportsQuiz && game.manifest.id === 'quiz-or-die') {
  const max = roundConfig.max
  watch(level, current => {
    roundConfig.max = current === 'off' ? max : Math.min(20, max)
    roundConfig.value = Math.min(roundConfig.max, roundConfig.value)
  }, { immediate: true })
}

/** Aplica el idioma de la sala solo al juego integrado, conservando los borradores y mazos propios. */
function resolveConfig(): GameComposition {
  // A saved game that attaches a creator pool deck: re-run buildConfig over THEIR rows
  // (not the frozen config.rounds), so it stays replayable + honors the round slider.
  if (game.buildConfig && game.contentPool && poolDeckInline) {
    const rows = poolRowsFor(game.contentPool, poolDeckInline)
    return game.buildConfig(roomCode, { rounds: roundConfig?.value, rows })
  }
  if (props.config) return props.config
  if (level.value !== 'off') {
    const cards = drawColombia(quizSeed ?? roomCode, level.value, size.value, roundOffset)
    const stock = game.manifest.id === 'quiz-or-die' ? game.buildConfig?.(roomCode, { rounds: size.value }) : undefined
    const base = fromDraft?.config ?? builtinGame(stock ?? game.defaultConfig, language)
    return colombiaGame(game.manifest.id, cards, base)
  }
  if (fromDraft?.config) return fromDraft.config
  const selection = picker?.selection ?? (roundConfig ? { rounds: roundConfig.value } : undefined)
  const stock = game.buildConfig
    ? game.buildConfig(roomCode, selection && { ...selection, roundOffset })
    : game.defaultConfig
  return builtinGame(stock, language)
}

function buildLoadedGame() {
  return hosted.buildLoadedGame(game, resolveConfig(), themeId)
}
function load() {
  room.host.loadGame(buildLoadedGame())
}
load()
/** Conserva la sala y avanza el mazo para los juegos que usan el desplazamiento. */
function playAgain() {
  roundOffset += size.value
  persistHostLobby(sessionContext, { roundOffset })
  room.host.nextGame(buildLoadedGame())
}
provide('dootPlayAgain', playAgain)
// Re-sample when the host changes the round count in the lobby (before start only).
if (picker) watch(() => picker.selection, () => { if (room.phase.value === 'lobby') load() })
watch([level, quizCount, () => roundConfig?.value], () => {
  if (room.phase.value !== 'lobby') return
  persistHostLobby(sessionContext, { colombiaLevel: level.value, roundCount: roundConfig?.value ?? quizCount.value })
  load()
})
// Re-load with/without timers when the host toggles them (lobby only).
watch(timersOff, () => { if (room.phase.value === 'lobby') load() })

// Record a play once, when a saved game's room first leaves the lobby (the game
// actually started). Best-effort and fire-and-forget: a failed ping never disrupts
// the live room. Templates (no gameId) and re-entering the lobby don't re-count.
let playRecorded = false
if (props.gameId) {
  watch(
    () => room.phase.value,
    (phase) => {
      if (phase !== 'lobby' && !playRecorded) {
        playRecorded = true
        $fetch(`/api/games/${props.gameId}/play`, { method: 'POST' }).catch(() => {})
      }
    },
  )
}

// Persist the host's lobby choices the moment the game leaves the lobby, so a host
// reload mid-game rebuilds the identical config and resumes (see tryResumeMidGame).
watch(
  () => room.phase.value,
  (phase) => {
    if (phase !== 'lobby') {
      persistHostLobby(sessionContext, {
        roundCount: level.value !== 'off' ? size.value : roundConfig?.value,
        colombiaLevel: level.value,
        // Responde o muere recarga al pedir revancha. Guarda la posición siguiente al terminar.
        roundOffset: phase === 'results' && game.manifest.id === 'quiz-or-die' && level.value !== 'off'
          ? roundOffset + size.value : roundOffset,
        timersOff: timersOff.value,
        contentFilter: contentFilter.value,
        fingerprint: hosted.fingerprint.value,
      })
    }
  },
)

const HostView = plugin.components?.Host ?? GameHost
const playerCount = computed(() => room.players.value.length)

// "New room": drop this tab's room and reload for a brand-new code + clean roster, so a
// fresh GROUP joins from scratch. The unambiguous "new session" action — offered in the
// lobby and on the results screen. (To replay with the SAME crowd, use Play again.)
function newRoom() {
  resetHostSession(sessionContext)
  if (typeof window !== 'undefined') window.location.reload()
}
provide('dootNewRoom', newRoom)
// "End game": bail out of a game that's mid-round (e.g. a false start) and start fresh.
// Confirmed, since it abandons the running round for everyone in it.
function endGame() {
  if (
    typeof window !== 'undefined' &&
    !window.confirm(dootText('End this game and start a fresh room? Everyone in the current round will be sent to a new lobby.'))
  )
    return
  newRoom()
}
</script>

<template>
  <Stage>
    <template #bar>
      <NuxtLink to="/" class="home-link" :aria-label="dootText('Doot home')"><DootLogo :size="40" /></NuxtLink>
      <div class="bar-right">
        <span class="chip">{{ playerCount }} {{ playerCount === 1 ? dootText('player') : dootText('players') }}</span>
        <span class="chip" :class="room.connected.value ? 'live' : 'dead'">
          {{ room.connected.value ? dootText('connected') : dootText('connecting…') }}
        </span>
        <span class="code mono">{{ room.code.value }}</span>
        <button
          v-if="room.phase.value === 'active'"
          type="button"
          class="newroom danger"
          :title="dootText('End this game and start a fresh room')"
          @click="endGame"
        >
          {{ dootText('End game') }}
        </button>
        <button v-else type="button" class="newroom" :title="dootText('Start a fresh room with a new code')" @click="newRoom">{{ dootText('New room') }}</button>
      </div>
    </template>
    <component :is="HostView" :plugin="plugin">
      <template v-if="picker || supportsQuiz" #categoryPicker>
        <CategoryRounds v-if="picker" :picker="picker" />
        <ColombiaTrivia v-else v-model:level="level" :dedicated="dedicated"
          :count="roundConfig ? undefined : quizCount" @update:count="quizCount = $event ?? defaultQuizSize" />
      </template>
    </component>
  </Stage>
</template>

<style scoped>
.home-link {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  border-radius: 10px;
}
.home-link:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}
.bar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-weight: 700;
  font-size: 13px;
  border: var(--bd) solid var(--line-soft);
  background: var(--surface);
  border-radius: 999px;
  padding: 6px 13px;
}
.chip.live {
  color: var(--c5-text);
}
.chip.dead {
  color: var(--mute);
}
.code {
  font-weight: 700;
  font-size: 22px;
  letter-spacing: 0.3em;
  color: var(--primary);
  padding-left: 0.3em;
}
.newroom {
  font-weight: 700;
  font-size: 12px;
  border: var(--bd) solid var(--line-soft);
  background: var(--surface);
  color: var(--ink-soft);
  border-radius: 999px;
  padding: 6px 12px;
  cursor: pointer;
}
.newroom:hover {
  color: var(--ink);
  border-color: var(--line);
}
.newroom:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
.newroom.danger {
  color: var(--danger, #d9534f);
  border-color: color-mix(in srgb, var(--danger, #d9534f) 45%, transparent);
}
.newroom.danger:hover {
  color: #fff;
  background: var(--danger, #d9534f);
  border-color: var(--danger, #d9534f);
}
</style>
