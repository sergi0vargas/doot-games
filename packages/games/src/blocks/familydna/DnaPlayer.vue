<script setup lang="ts">
/** El pase se confirma igual que una preferencia y queda fuera de la comparación. @author Sergio Vargas */
import { OptionGrid } from '@doot-games/ui'
import { useDootText } from '@doot-games/ui/locale'
import type { DnaContent, DnaInput } from './block'
import { PASS } from './matches'

defineProps<{ content: DnaContent; modelValue: DnaInput; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: DnaInput] }>()
const t = useDootText()
</script>

<template>
  <section class="dna-pick">
    <small class="kicker">{{ content.subject }}</small>
    <strong>{{ t('Pick your own favorite.') }}</strong>
    <OptionGrid :options="content.options" :disabled="disabled" :selected="modelValue.choice"
      @select="emit('update:modelValue', { choice: $event })" />
    <button type="button" class="btn btn-ghost skip" :aria-pressed="modelValue.choice === PASS"
      :disabled="disabled" @click="emit('update:modelValue', { choice: PASS })">
      {{ modelValue.choice === PASS ? '✓ ' : '' }}{{ t('Pass this question') }}
    </button>
  </section>
</template>

<style scoped>
.dna-pick { display: grid; gap: 12px; overflow-wrap: anywhere; }
strong { font-size: 1.15rem; }
.skip[aria-pressed=true] { outline: 3px solid var(--primary); }
</style>
