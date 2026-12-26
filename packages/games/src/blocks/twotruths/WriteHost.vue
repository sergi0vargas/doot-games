<script setup lang="ts">
/** Instrucciones de escritura en la pantalla común, sin borradores ni marcas. @author Sergio Vargas */
import { useDootText } from '@doot-games/ui/locale'
const t = useDootText()
</script>

<template>
  <section class="rules">
    <div class="tokens" aria-hidden="true"><span>✓</span><span>✓</span><span>?</span></div>
    <h2>{{ t('Write two truths and one lie about yourself.') }}</h2>
    <p>{{ t('Mark the lie on your phone and confirm. You can also pass.') }}</p>
  </section>
</template>

<style scoped>
.rules { text-align: center; display: grid; gap: 20px; }
.tokens { display: flex; justify-content: center; gap: 10px; }
.tokens span { display: grid; place-items: center; width: 72px; height: 88px; font-size: 44px; font-weight: 900; color: #213250; background: #83eac2; border: 3px solid #213250; border-radius: 15px; box-shadow: 0 5px #213250; }
.tokens span:first-child { transform: rotate(-9deg); }
.tokens span:last-child { background: #ffba72; transform: rotate(9deg); }
h2 { font-size: clamp(24px, 2.7vw, 44px); line-height: 1.15; }
p { font-size: clamp(16px, 1.6vw, 26px); }
</style>
