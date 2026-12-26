<script setup lang="ts">
/** El celular distingue la respuesta propia de una predicción. @author Sergio Vargas */
import { injectDootRoom } from '@doot-games/engine/vue'
import { OptionGrid } from '@doot-games/ui'
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { PASS, type KnowContent, type KnowInput } from './block'

defineProps<{ content: KnowContent; modelValue: KnowInput; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: KnowInput] }>()
const room = injectDootRoom()
const t = useDootText()
</script>

<template>
  <div class="card-pick">
    <small class="kicker">{{ content.subject }}</small>
    <strong v-if="!content.focus || content.focus.id === room.me.value.id">{{ t('Your turn! Pick your own answer.') }}</strong>
    <strong v-else>{{ formatMessage(t('What will {name} choose?'), { name: content.focus.name }) }}</strong>
    <OptionGrid :options="content.options" :disabled="disabled" :selected="modelValue.choice"
      @select="emit('update:modelValue', { choice: $event })" />
    <button type="button" class="btn btn-ghost skip" :aria-pressed="modelValue.choice === PASS"
      :disabled="disabled" @click="emit('update:modelValue', { choice: PASS })">
      {{ modelValue.choice === PASS ? '✓ ' : '' }}{{ t('Pass this question') }}
    </button>
  </div>
</template>

<style scoped>
.card-pick { display: grid; gap: 10px; overflow-wrap: anywhere; }
strong { font-size: 1.15rem; }
.skip[aria-pressed=true] { outline: 3px solid var(--primary); }
</style>
