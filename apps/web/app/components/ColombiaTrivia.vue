<script setup lang="ts">
/** Configura las preguntas colombianas sin afectar los mazos de los jugadores. @author Sergio Vargas */
import { useDootText } from '@doot-games/ui/locale'
import { levels, maxQuizSize, type ColombiaLevel } from '../utils/trivia-colombia'

const t = useDootText()
const level = defineModel<ColombiaLevel | 'off'>('level', { required: true })
const count = defineModel<number>('count')
defineProps<{ dedicated?: boolean; session?: boolean }>()
</script>

<template>
  <section class="colombia-trivia">
    <label v-if="!dedicated" class="toggle">
      <input type="checkbox" :checked="level !== 'off'" @change="level = level === 'off' ? 'mixed' : 'off'">
      {{ t('Colombia quiz in Spanish') }}
    </label>
    <template v-if="level !== 'off'">
      <div class="selectors">
        <label>
          {{ t('Difficulty') }}
          <select v-model="level" class="trivia-level">
            <option value="mixed">{{ t('All levels') }}</option>
            <option v-for="name in levels" :key="name" :value="name">{{ t(name) }}</option>
          </select>
        </label>
        <label v-if="count != null">
          {{ t('Questions per game') }}
          <select v-model.number="count" class="trivia-count">
            <option v-for="n in maxQuizSize - 2" :key="n" :value="n + 2">{{ n + 2 }}</option>
          </select>
        </label>
      </div>
      <p>{{ level === 'mixed' ? t('120 questions across three levels. A fresh draw each game.') : t('40 questions at this level. A fresh draw each game.') }}</p>
      <p v-if="session">{{ t('Applies to the trivia games in this session.') }}</p>
    </template>
  </section>
</template>

<style scoped>
.colombia-trivia { width: min(100%, 650px); margin-top: 12px; text-align: left; font-weight: 700; font-size: 14px; }
.toggle { display: flex; align-items: center; gap: 8px; cursor: pointer; }
input { width: 18px; height: 18px; accent-color: var(--primary); }
.selectors { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr)); gap: 10px; margin: 8px 0; }
select { display: block; margin-top: 4px; padding: 8px; width: 100%; color: var(--ink); background: var(--surface); border: 2px solid var(--line-soft); border-radius: 12px; font: inherit; font-size: 16px; }
p { font-size: 13px; margin: 3px 0; font-weight: 600; }
</style>
