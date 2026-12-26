<script setup lang="ts">
/** Modos, temas y duración antes de iniciar una partida. @author Sergio Vargas */
import { categorySettings } from '@doot-games/games'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed, ref } from 'vue'
import type { CategoryPicker } from '../composables/useCategoryRounds'

const props = defineProps<{ picker: CategoryPicker }>()
const t = useDootText()
const expanded = ref(false)
const settings = computed(() => categorySettings(props.picker.options, props.picker.selection))
const selected = computed(() => props.picker.selection.categoryIds)
const choices = computed(() => {
  const min = props.picker.options.min
  return Array.from({ length: settings.value.max - min + 1 }, (_, i) => min + i)
})

/** Cada sorteo tiene una semilla que se conserva al recargar o ajustar la duración. */
function chooseMode(modeId: string) {
  expanded.value = !modeId
  const { rounds, categoryIds } = props.picker.selection
  props.picker.selection = categorySettings(props.picker.options, {
    modeId, rounds, categoryIds, mixSeed: String(Math.random()),
  }).selection
}

/** Ajusta la duración y permite modificar los temas de cualquier modo. */
function choose(categoryIds: string[]) {
  if (!categoryIds.length) return
  props.picker.selection = categorySettings(props.picker.options, {
    categoryIds, rounds: props.picker.selection.rounds,
  }).selection
}

/** Alterna una categoría sin dejar vacío el banco. */
function toggle(id: string) {
  const ids = selected.value
  choose(ids.includes(id) ? ids.filter(key => key !== id) : [...ids, id])
}

/** Mantiene el modo y los temas al variar únicamente la cantidad de preguntas. */
function resize(rounds: number) {
  props.picker.selection = { ...props.picker.selection, rounds }
}
</script>

<template>
  <section class="category-picker">
    <div class="settings-row">
      <label v-if="picker.options.modes?.length">
        {{ t('Play mode') }}
        <select class="play-mode" :value="settings.mode?.id ?? ''" @change="chooseMode(($event.target as HTMLSelectElement).value)">
          <option v-for="mode in picker.options.modes" :key="mode.id" :value="mode.id">{{ t(mode.label) }}</option>
          <option value="">{{ t('Custom mix') }}</option>
        </select>
      </label>
      <label>
        {{ t('Questions per game') }}
        <select class="round-count" :value="picker.selection.rounds" @change="resize(Number(($event.target as HTMLSelectElement).value))">
          <option v-for="n in choices" :key="n" :value="n">{{ n }}</option>
        </select>
      </label>
    </div>
    <div class="summary">
      <span>{{ t(settings.mode?.description ?? 'Pick any combination of topics.') }}</span>
      <button v-if="settings.mode && 'sample' in settings.mode" class="link reshuffle" type="button"
        @click="chooseMode(settings.mode.id)">{{ t('Shuffle topics') }}</button>
    </div>
    <div class="topic-panel">
      <button class="disclosure" type="button" :aria-expanded="expanded" @click="expanded = !expanded">
        <span aria-hidden="true">{{ expanded ? '▾' : '▸' }}</span>
        {{ formatMessage(t('Topics selected · {count}'), { count: selected.length }) }}
      </button>
      <div v-if="expanded" class="customize">
        <div class="heading">
          <button type="button" class="link all" :disabled="selected.length === picker.options.categories.length"
            @click="choose(picker.options.categories.map(c => c.id))">{{ t('Select all categories') }}</button>
          <span v-if="selected.length === 1">{{ t('Keep at least one category selected.') }}</span>
        </div>
        <div class="topics" role="group" :aria-label="t('Choose categories')">
          <div v-for="topic in picker.options.categories" :key="topic.id" class="topic-row">
            <button type="button" class="topic" :data-category="topic.id" :aria-pressed="selected.includes(topic.id)"
              :disabled="selected.length === 1 && selected.includes(topic.id)" @click="toggle(topic.id)">
              <span class="tick" aria-hidden="true">{{ selected.includes(topic.id) ? '✓' : '' }}</span>
              {{ t(topic.label) }}
            </button>
            <button type="button" class="only" :aria-label="formatMessage(t('Only {topic}'), { topic: t(topic.label) })"
              @click="choose([topic.id])">{{ t('Only this topic') }}</button>
          </div>
        </div>
      </div>
    </div>
    <div class="limits" aria-live="polite">
      <span>{{ formatMessage(t('{count} questions available'), { count: settings.available }) }}</span>
      <span>{{ formatMessage(t('Up to {max} per game'), { max: settings.max }) }}</span>
    </div>
  </section>
</template>

<style scoped>
.category-picker { margin-top: 16px; width: min(100%, 650px); text-align: left; }
.settings-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 156px), 1fr)); gap: 10px; }
label { display: grid; gap: 5px; font-weight: 800; font-size: 14px; }
select, .topic-panel { background: var(--surface); color: var(--ink); border: 2px solid var(--line-soft); border-radius: 12px; }
select { padding: 8px 10px; width: 100%; min-width: 0; font: inherit; font-size: 16px; cursor: pointer; }
.play-mode { border-color: var(--primary); }
.heading, .summary, .limits { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 10px; font-size: 13px; font-weight: 650; color: var(--ink-soft); }
.summary { margin: 7px 0; font-size: 14px; }
.limits { margin-top: 7px; }
button { background: none; color: var(--ink); border: 0; font: inherit; font-weight: 750; cursor: pointer; }
button:disabled { cursor: default; }
.link { text-decoration: underline; padding: 4px 0; }
.link:disabled { opacity: .55; text-decoration: none; }
.disclosure { width: 100%; text-align: left; padding: 10px 12px; border-radius: 10px; font-size: 15px; }
.disclosure span { color: var(--primary); margin-right: 6px; }
.customize { padding: 0 10px 10px; }
.heading { margin-bottom: 6px; }
.topics { display: grid; gap: 6px; max-height: min(38vh, 300px); overflow-y: auto; padding: 3px; }
.topic-row { display: flex; align-items: stretch; border: 1px solid var(--line-soft); border-radius: 10px; }
.topic { display: flex; flex: 1; align-items: center; gap: 8px; text-align: left; min-height: 42px; border-radius: 9px 0 0 9px; font-size: 14px; padding: 6px 8px; }
.topic[aria-pressed=true] { background: color-mix(in srgb, var(--primary) 9%, var(--surface)); }
.tick { flex: none; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 6px; border: 2px solid var(--line-soft); }
.topic[aria-pressed=true] .tick { color: var(--primary-ink); background: var(--primary); border-color: var(--primary); }
.only { font-size: 13px; padding: 6px 10px; border-left: 1px solid var(--line-soft); border-radius: 0 9px 9px 0; }
.only:hover, .disclosure:hover { background: var(--surface-2); }
</style>
