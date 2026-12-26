<script setup lang="ts">
/** El autor decide en privado qué frase inventó. Solo se envía el trío confirmado. @author Sergio Vargas */
import { formatMessage, useDootText } from '@doot-games/ui/locale'
import { computed, shallowRef } from 'vue'
import { LIMIT, blankDraft, distinct, type Draft } from './turns'

const props = defineProps<{ modelValue: Draft; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: Draft] }>()
const t = useDootText()
const saved = shallowRef<Draft>()
const duplicate = computed(() => props.modelValue.lines.every(line => line.trim()) && !distinct(props.modelValue.lines))

/** Al editar una afirmación se mantienen las otras y la marca de mentira. */
function edit(index: number, event: Event) {
  const lines = [...props.modelValue.lines]
  lines[index] = (event.target as HTMLInputElement).value.slice(0, LIMIT)
  emit('update:modelValue', { ...props.modelValue, lines })
}

/** Un pase envía campos vacíos y permite recuperar el borrador mientras no se confirme. */
function togglePass() {
  if (props.modelValue.pass) emit('update:modelValue', saved.value ?? blankDraft())
  else {
    saved.value = props.modelValue
    emit('update:modelValue', { ...blankDraft(), pass: true })
  }
}
</script>

<template>
  <section class="trio">
    <strong>{{ t('Write two truths and one lie about yourself. Mark the lie below.') }}</strong>
    <template v-if="!modelValue.pass">
      <div v-for="(line, i) in modelValue.lines" :key="i" class="statement" :class="{ invented: modelValue.lie === i }">
        <label :for="'statement-' + i">{{ formatMessage(t('Statement {number}'), { number: i + 1 }) }}</label>
        <button type="button" class="mark-lie" :aria-pressed="modelValue.lie === i" :disabled="disabled"
          @click="emit('update:modelValue', { ...modelValue, lie: i })">
          {{ modelValue.lie === i ? t('✓ My lie') : t('Mark as lie') }}
        </button>
        <input :id="'statement-' + i" :value="line" :maxlength="LIMIT" :disabled="disabled" autocomplete="off"
          :placeholder="t('Something about me…')" @input="edit(i, $event)" />
      </div>
      <small v-if="duplicate" role="alert">{{ t('Make all three statements different.') }}</small>
      <small v-else>{{ t('Only you see your mark. We shuffle the statements before voting.') }}</small>
    </template>
    <button type="button" class="btn btn-ghost pass-trio" :aria-pressed="modelValue.pass" :disabled="disabled" @click="togglePass">
      {{ modelValue.pass ? t('✓ Pass without sharing') : t('Pass without sharing') }}
    </button>
  </section>
</template>

<style scoped>
.trio { display: grid; gap: 10px; }
.statement { display: grid; grid-template-columns: 1fr auto; gap: 6px; align-items: center; border: 2px solid var(--line-soft); border-radius: 14px; padding: 8px 10px; }
label, button { font-family: inherit; font-weight: 800; font-size: .88rem; }
.mark-lie { color: var(--ink); background: var(--surface-2); border: 1px solid var(--line-soft); border-radius: 20px; min-height: 36px; padding: 4px 10px; cursor: pointer; }
.invented { border-color: #e0653f; }
button[aria-pressed=true] { color: #401834; background: #ffca6a; }
input { grid-column: 1 / -1; width: 100%; min-width: 0; color: var(--ink); background: var(--surface-2); border: 0; border-radius: 8px; font: inherit; font-size: 16px; padding: 10px; }
small { line-height: 1.35; }
</style>
