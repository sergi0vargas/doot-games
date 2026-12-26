<script setup lang="ts">
/** Papel, solicitud de relevo y papeleta individual. @author Sergio Vargas */
import { injectDootRoom } from '@doot-games/engine/vue'
import { useDootText } from '@doot-games/ui/locale'
import { computed, shallowRef, watch } from 'vue'
import type { Ballot, CaseFile, Hearing } from './court'
import Verdict from './Verdict.vue'

const props = defineProps<{ content: CaseFile }>()
const t = useDootText()
const room = injectDootRoom()
const hearing = shallowRef<Hearing>()
const me = computed(() => room.me.value.id)
const eligible = computed(() => props.content.people?.some(p => p.id === me.value))
const role = computed(() => hearing.value?.roles.accused === me.value ? 'accused' :
  hearing.value?.roles.defense === me.value ? 'defense' : 'jury')
const input = computed(() => room.inputFor(room.round.value.index) as Ballot | undefined)
const requested = computed(() => input.value?.id === props.content.channel && input.value?.choice === 'withdraw')
const voted = computed(() => !!hearing.value?.ballot && input.value?.id === hearing.value.ballot)

/** Parte del reparto inicial y recupera el último cambio o fallo al reconectar. */
watch(() => props.content.channel, (channel, _, cleanup) => {
  hearing.value = props.content.roles ? { roles: props.content.roles } : undefined
  if (!channel) return
  cleanup(room.onExtra(channel, value => {
    if (value) hearing.value = value as unknown as Hearing
  }))
}, { immediate: true })

/** Un actor puede pedir relevo. Solo un jurado puede emitir un voto. */
function send(choice: Ballot['choice']) {
  const stage = hearing.value
  if (!stage || stage.decision || !eligible.value || voted.value) return
  if (choice === 'withdraw') {
    if (stage.ballot || role.value === 'jury' || requested.value || !props.content.channel) return
    room.submit({ id: props.content.channel, choice })
  } else if (stage.ballot && role.value === 'jury') room.submit({ id: stage.ballot, choice })
}
</script>

<template>
  <section class="court-phone" aria-live="polite">
    <h2>{{ content.subject }}</h2>
    <p>{{ content.prompt }}</p>
    <Verdict v-if="hearing?.decision" :decision="hearing.decision" />
    <template v-else-if="eligible && hearing">
      <strong class="role" :data-role="role">{{ role === 'accused' ? t('On trial') : role === 'defense' ? t('Defense') : t('Jury') }}</strong>
      <template v-if="!hearing.ballot">
        <p v-if="role === 'jury'">{{ t('Listen to the alibi. You will vote after the defense speaks.') }}</p>
        <p v-else-if="requested">{{ t('The host received your request for a substitute.') }}</p>
        <template v-else>
          <p>{{ role === 'accused' ? t('Invent a ridiculous alibi and say it out loud.') : t('Defend the accused out loud. Make up a witness or a piece of evidence!') }}</p>
          <button class="btn btn-ghost withdraw" type="button" @click="send('withdraw')">{{ t('Pass my role') }}</button>
        </template>
      </template>
      <p v-else-if="role !== 'jury'">{{ t('The jury is voting. Keep a straight face!') }}</p>
      <p v-else-if="voted" class="voted">{{ input?.choice === 'pass' ? t('You passed this turn.') : t('Locked in') }}</p>
      <template v-else>
        <button class="btn ruling guilty" type="button" @click="send('guilty')">{{ t('Guilty') }}</button>
        <button class="btn ruling innocent" type="button" @click="send('innocent')">{{ t('Innocent') }}</button>
        <button class="btn btn-ghost abstain" type="button" @click="send('pass')">{{ t('Pass (no penalty)') }}</button>
      </template>
    </template>
    <p v-else>{{ t('Watch the big screen') }}</p>
  </section>
</template>

<style scoped>
.court-phone { display: grid; text-align: center; gap: 16px; overflow-wrap: anywhere; line-height: 1.4; }
.role { font-size: 1.35em; border-block: 2px solid var(--line-soft); padding: 10px; }
.ruling { min-height: 58px; color: #402037; background: #ffdfb7; }
.innocent { color: #123c43; background: #a6e6db; }
</style>
