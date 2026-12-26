<script setup lang="ts">
/** Galería de premiación compartida entre la pantalla y los celulares. @author Sergio Vargas */
import type { StandardResults } from '@doot-games/sdk'
import { ConfettiBurst, Icon } from '@doot-games/ui'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed } from 'vue'
import type { AwardRecap } from '../../blocks/familyaward/block'

const props = defineProps<{
  results: StandardResults; me?: string | null; compact?: boolean; teams?: string[]; order?: string[]
}>()
const t = useDootText()
/** Destaca los premios propios sin depender de nombres únicos. */
const awards = computed(() => ((props.results.recap as AwardRecap | undefined)?.awards ?? [])
  .map(award => ({ ...award, mine: award.winners.some(p => p.id === props.me) })))
</script>

<template>
  <section class="ceremony" :class="{ compact }">
    <ConfettiBurst v-if="awards.length" :count="compact ? 24 : 70" />
    <h2>{{ t('Awards ceremony') }}</h2>
    <p v-if="!awards.length">{{ t('No awards this time. Try another set of nominations!') }}</p>
    <ol v-else>
      <li v-for="(award, i) in awards" :key="i" :class="{ mine: award.mine }">
        <div class="medal"><Icon name="crown" :size="28" /></div>
        <h3>{{ award.subject }}</h3>
        <small v-if="award.winners.length > 1">{{ t('Shared award') }}</small>
        <div v-for="winner in award.winners" :key="winner.id" class="recipient">
          <b>{{ winner.name }}</b>
          <span>{{ winner.votes === 1 ? t('1 vote received') : formatMessage(t('{count} votes received'), { count: winner.votes }) }}</span>
        </div>
        <p>{{ award.prompt }}</p>
        <strong v-if="award.mine">{{ t('You won this award!') }}</strong>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.ceremony { position: relative; padding: 12px; text-align: center; overflow-wrap: anywhere; }
h2 { font-size: clamp(28px, 4vw, 58px); line-height: 1.1; margin-bottom: 22px; }
ol { list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 18px; margin: auto; padding: 0; max-width: 1280px; }
.compact ol { grid-template-columns: 1fr; }
li { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 22px 16px;
  background: radial-gradient(ellipse at 50% 0%, #942643, #401139 74%); color: #fff6e5;
  border: 2px solid #ffc54c; border-radius: 24px; outline: 1px solid #ffda7370; outline-offset: -8px; }
.medal { display: grid; place-items: center; border-radius: 50%; width: 46px; height: 46px;
  background: linear-gradient(130deg, #ffb22e, #fff4bc, #ffb22e); color: #7c2539; box-shadow: 0 4px #b45a26; }
h3 { font-size: 1.3rem; line-height: 1.15; color: #ffdc80; margin: 6px 0; }
.recipient { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 10px; }
b { font-size: 1.65rem; line-height: 1.15; }
span { border-radius: 16px; padding: 4px 10px; background: #ffffff20; }
p { margin: 5px auto 0; max-width: 36ch; }
.mine { box-shadow: 0 0 0 4px #ffce51; }
strong { color: #ffdc80; }
</style>
