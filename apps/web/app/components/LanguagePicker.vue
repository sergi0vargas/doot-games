<script setup lang="ts">
/** Selector persistente para la portada y la entrada desde un QR. @author Sergio Vargas */
const { $language: language } = useNuxtApp()
</script>

<template>
  <select v-model="language" class="language-picker" :aria-label="language === 'en' ? 'Language' : 'Idioma'">
    <option lang="es-CO" value="es-CO">Español (CO)</option>
    <option lang="en" value="en">English</option>
  </select>
</template>

<style scoped>
.language-picker {
  flex: none;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface, white);
  color: var(--ink);
  padding: 7px;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
</style>
