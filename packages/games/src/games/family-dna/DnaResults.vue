<script setup lang="ts">
/** Tablero de parejas y desglose por tema en la pantalla y los celulares. @author Sergio Vargas */
import type { StandardResults } from '@doot-games/sdk'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed, ref } from 'vue'
import { board, MIN_SHARED, type DnaRecap, type Pair } from '../../blocks/familydna/matches'

const props = defineProps<{
  results: StandardResults; me?: string | null; compact?: boolean; teams?: string[]; order?: string[]
}>()
const t = useDootText()
const personal = ref(!!props.me)
const recap = computed(() => (props.results.recap as DnaRecap | undefined) ?? { people: [], pairs: [] })
const rows = computed(() => board(recap.value, personal.value ? props.me : null))
/** Identifica a cada integrante por su posición en el listado de esta partida. */
function pairName(pair: Pair) {
  return formatMessage(t('{first} and {second}'), {
    first: recap.value.people[pair.a]?.name ?? '', second: recap.value.people[pair.b]?.name ?? '',
  })
}
</script>

<template>
  <section class="dna-results" :class="{ compact }">
    <header>
      <h2>{{ t('Matches this game') }}</h2>
      <p>{{ formatMessage(t('Only questions both answered count. Minimum · {count}.'), { count: MIN_SHARED }) }}</p>
      <div v-if="me" class="switch">
        <button type="button" class="btn btn-ghost" :aria-pressed="personal" @click="personal = true">{{ t('My matches') }}</button>
        <button type="button" class="btn btn-ghost all-pairs" :aria-pressed="!personal" @click="personal = false">{{ t('All pairs') }}</button>
      </div>
    </header>
    <p v-if="!recap.pairs.length" class="empty">{{ t('Play with at least two people to see matches.') }}</p>
    <div v-if="rows.ranked.length" class="pairs">
      <details v-for="p in rows.ranked" :key="p.a + '-' + p.b" class="pair"
        :class="{ top: p.rank === 1 && p.matches > 0 }">
        <summary>
          <span class="ring" :style="{ '--share': p.percent + '%' }"><b>{{ p.percent }}%</b></span>
          <span class="info">
            <small v-if="p.matches > 0">{{ formatMessage(t('Place {rank}'), { rank: p.rank }) }}</small>
            <strong class="pair-name">{{ pairName(p) }}</strong>
            <span class="base">{{ formatMessage(t('{matches} of {shared} answers matched'), { matches: p.matches, shared: p.shared }) }}</span>
          </span>
          <span v-if="p.topics[0]?.rare" class="surprise">
            {{ formatMessage(t('They picked an option nobody else chose in {topic}'), { topic: p.topics[0].subject }) }}
          </span>
          <span class="more">{{ t('Matches by topic') }}</span>
        </summary>
        <ul>
          <li v-for="topic in p.topics" :key="topic.subject">
            <span>{{ topic.subject }}
              <small v-if="topic.rare">{{ formatMessage(t('Choices unique to this pair · {count}'), { count: topic.rare }) }}</small>
            </span>
            <b>{{ topic.matches }} / {{ topic.shared }}</b>
          </li>
        </ul>
      </details>
    </div>
    <section v-if="rows.pending.length" class="pending">
      <h3>{{ t('More answers needed') }}</h3>
      <div v-for="p in rows.pending" :key="p.a + '-' + p.b" class="pending-row">
        <b>{{ pairName(p) }}</b>
        <span>{{ p.shared ? formatMessage(t('Questions both answered · {count}'), { count: p.shared }) : t('No questions answered by both') }}</span>
      </div>
    </section>
  </section>
</template>

<style scoped>
.dna-results { padding: 12px; overflow-wrap: anywhere; }
header, .empty { text-align: center; margin-bottom: 20px; }
h2 { font-size: clamp(28px, 3.6vw, 54px); line-height: 1.12; }
header p { margin: 8px auto; font-weight: 600; }
.switch { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 16px; }
.switch button { font-size: .9rem; padding: 9px 12px; }
.switch button[aria-pressed=true] { color: #fff8d7; background: #18385b; }
.pairs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); gap: 16px; align-items: start; max-width: 1200px; margin: auto; }
.compact .pairs { grid-template-columns: 1fr; }
.pair { --accent: #067969; --paper: #f5fffb; color: #153955; background: var(--paper); border: 2px solid #173653; border-radius: 22px; box-shadow: 0 4px #173653; }
.top { --accent: #72f3c6; --paper: #173653; color: #fff7dc; box-shadow: 0 4px #0a8b7b; }
summary { cursor: pointer; display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: center; padding: 19px; list-style: none; }
summary::-webkit-details-marker { display: none; }
summary:focus-visible { outline: 3px solid var(--primary); border-radius: 18px; }
.ring { width: 84px; aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center; background: conic-gradient(var(--accent) var(--share), #879ca64a 0); }
.ring b { display: grid; place-items: center; background: var(--paper); width: 84%; height: 84%; border-radius: inherit; font-size: 1.26rem; }
.info { display: grid; gap: 4px; }
.info small, li small { color: var(--accent); font-weight: 800; display: block; }
.pair-name { font-size: clamp(20px, 1.8vw, 32px); line-height: 1.1; }
.base { font-size: 1rem; font-weight: 650; }
.surprise, .more { grid-column: 1 / -1; }
.surprise { background: #ffe184; color: #263757; padding: 9px 13px; border-radius: 12px; font-weight: 700; font-size: .93rem; }
.more { color: var(--accent); font-weight: 800; display: flex; justify-content: space-between; }
.more::after { content: '+'; }
details[open] .more::after { content: '−'; }
ul { margin: 0; padding: 0 18px 14px; }
li, .pending-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-top: 1px solid #8ca2b659; padding: 10px 0; }
li b { white-space: nowrap; }
.pending { margin: 26px auto 0; max-width: 1200px; }
.pending h3 { margin-bottom: 8px; }
.pending-row { flex-wrap: wrap; }
.compact { padding: 4px 2px 14px; }
.compact .ring { width: 66px; }
.compact .ring b { font-size: 1rem; }
.compact summary { padding: 14px; gap: 10px; }
</style>
