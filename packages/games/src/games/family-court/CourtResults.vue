<script setup lang="ts">
/** Acta compartida de los casos, sin clasificación individual. @author Sergio Vargas */
import type { StandardResults } from '@doot-games/sdk'
import { useDootText } from '@doot-games/ui/locale'
import { computed } from 'vue'
import Verdict from '../../blocks/familycourt/Verdict.vue'
import type { Decision } from '../../blocks/familycourt/court'

const props = defineProps<{ results: StandardResults; compact?: boolean; me?: string | null; teams?: string[]; order?: string[] }>()
const t = useDootText()
const cases = computed(() => (props.results.recap as { cases: { subject: string; decision: Decision }[] } | undefined)?.cases ?? [])
</script>

<template>
  <section class="casebook" :class="{ compact }">
    <h2>{{ t('Court adjourned!') }}</h2>
    <ol>
      <li v-for="(item, index) in cases" :key="index">
        <h3>{{ index + 1 }} · {{ item.subject }}</h3>
        <Verdict :decision="item.decision" />
      </li>
    </ol>
  </section>
</template>

<style scoped>
.casebook { max-width: 1100px; margin: auto; padding: 12px; text-align: center; overflow-wrap: anywhere; }
h2 { font-size: clamp(28px, 4vw, 54px); margin-bottom: 20px; }
ol { display: grid; list-style: none; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 310px), 1fr)); padding: 0; }
.compact ol { grid-template-columns: 1fr; }
h3 { margin-bottom: 10px; }
</style>
