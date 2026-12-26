<script setup lang="ts">
import { useDootText } from '@doot-games/ui/locale'

/** Traducción de la interfaz. @author Sergio Vargas */
const dootText = useDootText()

import { colombiaGames, familyGames, familySession, flagshipGames, gameCatalog } from '@doot-games/games/catalog'
import { themeList } from '@doot-games/themes'
import { GameCover } from '@doot-games/ui'
import { computed, ref, watch } from 'vue'

/** Traduce la ficha original sin modificar los juegos de la comunidad. */
function localGame(game: (typeof flagshipGames)[number]) {
  return { ...game, name: dootText(game.name), description: dootText(game.description) }
}

interface SavedGameSummary {
  id: string
  pluginId: string
  title: string
  themeId: string
  visibility: 'private' | 'unlisted' | 'public'
  authorName: string | null
  authorHandle: string | null
  description: string | null
  coverImage: string | null
  createdAt: number
}
const { data: pub } = await useFetch<{ games: SavedGameSummary[] }>('/api/games')
const publicGames = computed(() => pub.value?.games ?? [])
const typeName = (id: string) => dootText(gameCatalog.find((c) => c.id === id)?.name ?? id)

// ---- filters -------------------------------------------------------------
const search = ref('')
const quizGame = ref('guess')
const typeFilter = ref<string>('all')
const themeFilter = ref<string>('all')
const route = useRoute()
const familyOnly = computed(() => route.query.category === 'family')
/** La categoría admite enlaces directos y conserva la búsqueda al cambiar de colección. Autor Sergio Vargas. */
watch(familyOnly, () => {
  themeFilter.value = 'all'
  typeFilter.value = 'all'
})
const lineup = computed(() => familySession.map(typeName).join(' · '))
const types = computed(() => (familyOnly.value ? familyGames : gameCatalog).map((c) => ({ id: c.id, name: dootText(c.name) })))

useDootSeo({
  title: 'Browse party games on Doot',
  description: 'Ready-to-play Games From Doot plus games made by the community. Host any of them on a big screen.',
})

const q = computed(() => search.value.trim().toLowerCase())
function textMatch(title: string, type: string) {
  return !q.value || title.toLowerCase().includes(q.value) || typeName(type).toLowerCase().includes(q.value)
}

// "Games From Doot": ready-to-play flagships, hosted directly. Listed
// alphabetically by name for a predictable, scannable grid.
const doot = computed(() =>
  (familyOnly.value ? familyGames.map(localGame) : flagshipGames.map(localGame).sort((a, b) => a.name.localeCompare(b.name)))
    .filter((g) => typeFilter.value === 'all' || g.id === typeFilter.value)
    .filter((g) => themeFilter.value === 'all') // flagships are theme-agnostic
    .filter((g) => textMatch(g.name, g.id) || (gameCatalog.find((item) => item.id === g.id)?.name.toLowerCase().includes(q.value) ?? false)),
)
// Community: public games published by others.
const community = computed(() =>
  publicGames.value
    .filter((g) => typeFilter.value === 'all' || g.pluginId === typeFilter.value)
    .filter((g) => themeFilter.value === 'all' || g.themeId === themeFilter.value)
    .filter((g) => textMatch(g.title, g.pluginId)),
)

// Spotlight Retro Arcade in the top feature slot (fall back to the first flagship
// if it is ever removed).
const FEATURED_ID = 'retro-arcade'
const featured = computed(
  () => doot.value.find((g) => g.id === FEATURED_ID) ?? doot.value[0] ?? null,
)
</script>

<template>
  <main>
    <div class="wrap">
      <section class="section" :class="{ 'family-tools': familyOnly }" style="padding-top: 34px">
        <div class="section-head" style="margin-bottom: 18px">
          <div><span class="kicker">{{ dootText('Discover') }}</span><h2>{{ dootText('Explore games') }}</h2></div>
        </div>

        <div class="toolbar">
          <div class="search">
            <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
            <input v-model="search" type="search" :placeholder="dootText('Search games or topics')" :aria-label="dootText('Search games')" />
          </div>
          <div class="chips">
            <nav class="chip-row" :aria-label="dootText('Category')">
              <span class="filter-lbl">{{ dootText('Category') }}</span>
              <NuxtLink class="chip" :class="{ on: !familyOnly }" :aria-current="!familyOnly ? 'page' : undefined" to="/explore">{{ dootText('All') }}</NuxtLink>
              <NuxtLink class="chip" :class="{ on: familyOnly }" :aria-current="familyOnly ? 'page' : undefined" to="/explore?category=family">{{ dootText('Family Game Night') }}</NuxtLink>
            </nav>
            <div class="chip-row">
              <span id="filter-type-lbl" class="filter-lbl">{{ dootText('Type') }}</span>
              <div class="chip-scroll" role="group" aria-labelledby="filter-type-lbl">
                <button class="chip" :class="{ on: typeFilter === 'all' }" :aria-pressed="typeFilter === 'all'" @click="typeFilter = 'all'">{{ dootText('All') }}</button>
                <button v-for="t in types" :key="t.id" class="chip" :class="{ on: typeFilter === t.id }" :aria-pressed="typeFilter === t.id" @click="typeFilter = t.id">{{ dootText(t.name) }}</button>
              </div>
            </div>
            <div v-if="!familyOnly" class="chip-row">
              <span id="filter-theme-lbl" class="filter-lbl">{{ dootText('Theme') }}</span>
              <div class="chip-scroll" role="group" aria-labelledby="filter-theme-lbl">
                <button class="chip" :class="{ on: themeFilter === 'all' }" :aria-pressed="themeFilter === 'all'" @click="themeFilter = 'all'">{{ dootText('All') }}</button>
                <button v-for="t in themeList" :key="t.id" class="chip" :class="{ on: themeFilter === t.id }" :aria-pressed="themeFilter === t.id" @click="themeFilter = t.id">{{ dootText(t.name) }}</button>
              </div>
            </div>
          </div>
        </div>

        <!-- featured Game From Doot -->
        <div v-if="familyOnly" class="family-session">
          <div>
            <span class="kicker">{{ dootText('Family Game Night') }}</span>
            <h2>{{ dootText('Three games, one room code') }}</h2>
            <p>{{ lineup }}</p>
          </div>
          <NuxtLink to="/host/session?category=family" class="btn btn-primary">{{ dootText('Play all three') }}</NuxtLink>
        </div>
        <NuxtLink v-else-if="featured" :to="`/game/${featured.id}`" class="feature">
          <div class="fcontent">
            <span class="fkick">{{ dootText('Featured · Game From Doot') }}</span>
            <h2>{{ featured.name }}</h2>
            <p>{{ featured.description }}</p>
            <span class="btn btn-primary">{{ dootText('Host now') }}</span>
          </div>
          <div class="fart"><GameCover :title="featured.name" :type="featured.id" :height="200" /></div>
        </NuxtLink>
      </section>

      <!-- Games From Doot: ready to play -->
      <section v-if="doot.length" class="section" :class="{ 'family-games': familyOnly }">
        <div class="section-head" :class="{ 'family-heading': familyOnly }">
          <div><span class="kicker">{{ dootText('Ready to play') }}</span><h2>{{ familyOnly ? dootText('Family Game Night') : dootText('Games From Doot') }}</h2></div>
          <div v-if="familyOnly" class="quiz-actions">
            <label>
              <span>{{ dootText('Choose how to play') }}</span>
              <select v-model="quizGame" class="quiz-game">
                <option v-for="id in colombiaGames" :key="id" :value="id">{{ typeName(id) }}</option>
              </select>
            </label>
            <NuxtLink :to="'/host/' + quizGame + '?trivia=colombia'" class="btn btn-primary">{{ dootText('Play Colombia quiz') }} →</NuxtLink>
            <NuxtLink to="/editor/custom?seed=trivia-colombia" class="quiz-edit">{{ dootText('Edit a random set') }}</NuxtLink>
          </div>
        </div>
        <div class="grid">
          <NuxtLink v-for="g in doot" :key="g.id" :to="`/game/${g.id}`" class="card">
            <GameCover :title="g.name" :type="g.id" />
            <div class="card-body">
              <div class="card-title">{{ g.name }}</div>
              <p class="card-desc">{{ g.description }}</p>
              <span class="card-cta">{{ dootText('Host now →') }}</span>
            </div>
          </NuxtLink>
        </div>
      </section>

      <p v-else-if="familyOnly" class="empty">{{ dootText('No family games match your search.') }}</p>
      <!-- Community: public games -->
      <section v-if="!familyOnly" class="section">
        <div class="section-head"><div><span class="kicker">{{ dootText('From the community') }}</span><h2>{{ dootText('Public games') }}</h2></div></div>
        <div v-if="community.length" class="grid">
          <div v-for="g in community" :key="g.id" class="card card-link">
            <NuxtLink :to="`/g/${g.id}`" class="card-stretch" :aria-label="`${g.title}, view and host`" />
            <GameCover :title="g.title" :type="g.pluginId" :image="g.coverImage" />
            <div class="card-body">
              <div class="card-title">{{ g.title }}</div>
              <p v-if="g.description" class="card-desc">{{ g.description }}</p>
              <div class="card-meta">
                <span class="badge type">{{ typeName(g.pluginId) }}</span>
                <span class="badge">{{ g.themeId }}</span>
              </div>
              <NuxtLink v-if="g.authorHandle" :to="`/u/@${g.authorHandle}`" class="card-by card-by-link">{{ dootText('by @') }}{{ g.authorHandle }}</NuxtLink>
              <p v-else-if="g.authorName" class="card-by">{{ dootText('by') }} {{ g.authorName }}</p>
              <span class="card-cta">{{ dootText('View \x26 host →') }}</span>
            </div>
          </div>
        </div>
        <p v-else class="empty">
          {{ dootText('No public games yet.') }} <NuxtLink to="/create" class="explore-link">{{ dootText('Build one') }}</NuxtLink> {{ dootText('and set it public to see it here.') }}
        </p>
      </section>
    </div>
  </main>
</template>

<style scoped>
.family-tools { padding-bottom: 0; }
.family-games { padding-top: 32px; }
.family-heading { flex-wrap: wrap; }
.quiz-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; font-size: 14px; font-weight: 750; }
.quiz-actions label { display: grid; gap: 3px; }
.quiz-game { color: var(--ink); background: var(--surface); font: inherit; font-size: 16px; padding: 8px; border: 2px solid var(--line); border-radius: 12px; }
.quiz-edit { text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 650px) {
  .quiz-actions { width: 100%; display: grid; text-align: center; }
  .quiz-actions label { text-align: left; }
}
@media (min-width: 960px) {
  .family-games .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 390px) {
  .chip-row .filter-lbl { width: 69px; letter-spacing: .04em; }
  nav.chip-row .chip { padding-inline: 10px; }
}
.family-session { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; padding: clamp(18px, 2.25vw, 28px); gap: 20px; color: #fff8df; background: #432965; border: var(--bd) solid var(--line); border-radius: 22px; box-shadow: var(--shadow-sm); }
.family-session h2 { font-size: clamp(25px, 3vw, 40px); margin: 6px 0; line-height: 1.1; }
.family-session .kicker { color: #ffc978; }
.family-session p { line-height: 1.5; }
nav.chip-row { flex-wrap: wrap; }
nav .chip { text-decoration: none; }
.toolbar {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 26px;
}
.search {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--surface);
  border: var(--bd) solid var(--line);
  border-radius: 999px;
  padding: 13px 20px;
  box-shadow: var(--shadow-sm);
}
.search input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 16px;
  font-weight: 600;
  width: 100%;
  color: var(--ink);
  font-family: inherit;
}
.search input::placeholder {
  color: var(--mute);
}
.search .ic {
  flex: none;
  width: 20px;
  height: 20px;
  stroke: currentColor;
  fill: none;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  color: var(--ink-soft);
}
.chips {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
/* One quiet, single-line row per filter group. The chips scroll sideways rather
   than wrapping into a tall block that crowds the page. */
.chip-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.chip-scroll {
  display: flex;
  gap: 9px;
  align-items: center;
  overflow-x: auto;
  flex-wrap: nowrap;
  padding-bottom: 2px;
  scrollbar-width: thin;
  -ms-overflow-style: none;
  scroll-snap-type: x proximity;
}
.chip-scroll::-webkit-scrollbar {
  height: 5px;
}
.chip-scroll::-webkit-scrollbar-thumb {
  background: var(--line);
  border-radius: 999px;
}
.filter-lbl {
  flex: none;
  width: 76px;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--mute);
}
.chip {
  flex: none;
  scroll-snap-align: start;
  border: var(--bd) solid var(--line-soft);
  background: var(--surface);
  border-radius: 999px;
  padding: 8px 15px;
  font-weight: 700;
  font-size: 13px;
  color: var(--ink-soft);
  cursor: pointer;
  transition: all 0.12s;
  font-family: inherit;
}
.chip:hover {
  border-color: var(--line);
  color: var(--ink);
}
.chip.on {
  background: var(--ink);
  color: var(--bg);
  border-color: var(--line);
}
.feature {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  background: var(--surface);
  border: var(--bd) solid var(--line);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow);
  text-decoration: none;
  color: inherit;
  transition: transform 0.12s, box-shadow 0.12s;
}
.feature:hover {
  transform: translate(-2px, -3px);
  box-shadow: var(--shadow), var(--glow) color-mix(in srgb, var(--primary) 30%, transparent);
}
.fcontent {
  padding: 24px 26px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
}
.fkick {
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--primary);
  font-weight: 500;
}
.fcontent h2 {
  font-size: clamp(24px, 3vw, 30px);
  font-weight: 800;
  margin: 8px 0 8px;
  letter-spacing: -0.02em;
}
.fcontent p {
  font-size: 15px;
  color: var(--ink-soft);
  line-height: 1.45;
  margin-bottom: 16px;
  max-width: 42ch;
}
.fart {
  position: relative;
  min-height: 150px;
}
.fart :deep(.cover) {
  height: 100% !important;
  border-bottom: none;
  border-left: var(--bd) solid var(--line);
}
.card-desc {
  font-size: 14px;
  color: var(--ink-soft);
  line-height: 1.5;
  margin: 0 0 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-by {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-soft);
}
.card-cta {
  display: inline-block;
  margin-top: 4px;
  color: var(--primary);
  font-weight: 800;
  font-size: 14px;
}
.explore-link {
  color: var(--primary);
  font-weight: 700;
}
.empty {
  color: var(--ink-soft);
  padding: 16px 0 28px;
}
@media (max-width: 860px) {
  .feature {
    grid-template-columns: 1fr;
  }
  .fart {
    min-height: 160px;
    order: -1;
  }
  .fart :deep(.cover) {
    border-left: none;
    border-bottom: var(--bd) solid var(--line);
  }
}
</style>
