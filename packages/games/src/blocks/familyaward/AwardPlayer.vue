<script setup lang="ts">
/** Papeleta del celular con opción explícita de pasar. @author Sergio Vargas */
import { injectDootRoom } from '@doot-games/engine/vue'
import { useDootText } from '@doot-games/ui/locale'
import { computed } from 'vue'
import { PASS, type AwardContent, type AwardInput } from './block'

const props = defineProps<{ content: AwardContent; modelValue: AwardInput; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: AwardInput] }>()
const room = injectDootRoom()
const t = useDootText()
/** Excluye al votante por identificador aunque haya dos nombres iguales. */
const others = computed(() => (props.content.nominees ?? []).filter(p => p.id !== room.me.value.id))
</script>

<template>
  <section class="ballot">
    <small class="kicker">{{ content.subject }}</small>
    <strong>{{ t('Vote for someone else or pass.') }}</strong>
    <button v-for="person in others" :key="person.id" type="button" class="btn btn-ghost nominee"
      :aria-pressed="modelValue.choice === person.id" :disabled="disabled"
      @click="emit('update:modelValue', { choice: person.id })">
      {{ modelValue.choice === person.id ? '✓ ' : '' }}{{ person.name }}
    </button>
    <button type="button" class="btn btn-ghost pass" :aria-pressed="modelValue.choice === PASS" :disabled="disabled"
      @click="emit('update:modelValue', { choice: PASS })">
      {{ modelValue.choice === PASS ? '✓ ' : '' }}{{ t('Pass this nomination') }}
    </button>
  </section>
</template>

<style scoped>
.ballot { display: grid; gap: 10px; overflow-wrap: anywhere; }
button { white-space: normal; min-height: 48px; }
.pass { border-style: dashed; }
button[aria-pressed=true] { background: #ffda73; color: #361532; outline: 2px solid currentColor; }
</style>
