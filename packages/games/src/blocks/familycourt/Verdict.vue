<script setup lang="ts">
/** Fallo público compartido entre pantalla, celular y acta final. @author Sergio Vargas */
import { useDootText } from '@doot-games/ui/locale'
import { verdicts, type Decision } from './court'

defineProps<{ decision: Decision }>()
const t = useDootText()
</script>

<template>
  <div class="verdict" :data-ruling="decision.ruling">
    <strong>{{ t(verdicts[decision.ruling]) }}</strong>
    <p v-if="decision.ruling !== 'skipped'">
      {{ t('Guilty') }} · {{ decision.guilty }} &nbsp; {{ t('Innocent') }} · {{ decision.innocent }} &nbsp; {{ t('Abstentions') }} · {{ decision.pass }}
    </p>
  </div>
</template>

<style scoped>
.verdict { background: #ffe3a1; color: #49253a; padding: 1em; border: 2px solid currentColor; border-radius: 14px; line-height: 1.35; }
p { font-size: .85em; margin-top: .5em; }
</style>
