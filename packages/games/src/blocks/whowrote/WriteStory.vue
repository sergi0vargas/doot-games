<script setup lang="ts">
/** Permite pasar sin enviar el borrador. @author Sergio Vargas */
import { useDootText } from '@doot-games/ui/locale'
import QuipPlayer from '../quip/QuipPlayer.vue'
import type { Draft, Writing } from './block'

defineProps<{ content: Writing; modelValue: Draft; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: Draft] }>()
const t = useDootText()
</script>

<template>
  <div class="write-story">
    <strong>{{ t('Leave out your name. Only confirmed stories are shared.') }}</strong>
    <QuipPlayer :content="{ ...content, image: '', safetyAnswers: [] }" :model-value="modelValue"
      :disabled="disabled || modelValue.pass" @update:model-value="emit('update:modelValue', { text: $event.text, pass: false })" />
    <button type="button" class="btn btn-ghost pass-story" :disabled="disabled"
      :aria-pressed="modelValue.pass" @click="emit('update:modelValue', { text: '', pass: !modelValue.pass })">
      {{ modelValue.pass ? t('✓ Pass without sharing') : t('Pass without sharing') }}
    </button>
  </div>
</template>

<style scoped>
.write-story { display: grid; gap: 14px; }
.pass-story[aria-pressed=true] { outline: 3px solid var(--primary); }
</style>
