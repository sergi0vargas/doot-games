<script setup lang="ts">
/** El anfitrión dirige la audiencia, asigna suplentes y cierra sin esperar a ausentes. @author Sergio Vargas */
import { useVoteClock } from '../../runtime/countdown'
import type { RelayValue } from '@doot-games/engine'
import { injectDootRoom } from '@doot-games/engine/vue'
import { useDootText, formatMessage } from '@doot-games/ui/locale'
import { computed, ref, shallowRef, onMounted, onUnmounted } from 'vue'
import { courtId, decide, jury, type Ballot, type CaseFile, type Role, type Hearing } from './court'
import Verdict from './Verdict.vue'

const props = defineProps<{ content: CaseFile; inputs: Map<string, Ballot> }>()
const t = useDootText()
const room = injectDootRoom()
const parts: Role[] = ['accused', 'defense']
const hearing = shallowRef<Hearing>({ roles: props.content.roles ?? { accused: '', defense: '' } })
const jurors = computed(() => jury(props.content, hearing.value.roles))
const totals = computed(() => decide(props.content, hearing.value, props.inputs))
const canOpen = computed(() => jurors.value.length > 0 && parts.every(role => {
  const id = hearing.value.roles[role]
  return id && !withdrawn(id)
}) && hearing.value.roles.accused !== hearing.value.roles.defense)
const voteSeconds = useVoteClock(() => !!hearing.value.ballot && !hearing.value.decision)
const seconds = ref(0)
let clock: ReturnType<typeof setInterval> | undefined

/** Cronómetro de referencia para la defensa oral. El anfitrión decide cuándo terminar. */
function stopClock() {
  clearInterval(clock)
  clock = undefined
}
onUnmounted(stopClock)

/** Quien pasa un papel puede formar parte del jurado, sin tener que actuar. */
function withdrawn(id: string) {
  const input = props.inputs.get(id)
  return input?.id === props.content.channel && input?.choice === 'withdraw'
}

/** Actualiza el estado retenido para quienes vuelvan a entrar desde su celular. */
function publish(next: Hearing) {
  hearing.value = next
  if (props.content.channel) room.publishExtra(props.content.channel, next as unknown as RelayValue)
}

/** Cambia un solo papel antes de abrir la votación y conserva el otro. */
function replace(role: Role, event: Event) {
  const id = (event.target as HTMLSelectElement).value
  if (hearing.value.ballot || hearing.value.decision || withdrawn(id) || !jurors.value.some(p => p.id === id)) return
  publish({ roles: { ...hearing.value.roles, [role]: id } })
}

/** Congela el reparto y da a la votación un identificador distinto de las solicitudes de cambio. */
function openBallot() {
  if (!canOpen.value || hearing.value.ballot || hearing.value.decision) return
  stopClock()
  publish({ roles: hearing.value.roles, ballot: courtId() })
}

/** Guarda el fallo en la ronda del anfitrión antes de avanzar al cierre estándar. */
function closeCase(skip = false) {
  if (!room.host.can('lock') || hearing.value.decision || (!skip && !hearing.value.ballot)) return
  stopClock()
  const decision = skip ? decide(props.content, { roles: hearing.value.roles }, props.inputs) : totals.value
  const file = props.content
  file.decision = decision
  publish({ ...hearing.value, decision })
  room.host.lock()
  room.host.reveal()
}

// La primera audiencia puede entrar desde la sala de espera con el estado inicial intacto.
onMounted(() => {
  if (room.host.can('open')) room.host.openVoting()
  if (room.host.can('lock')) clock = setInterval(() => seconds.value++, 1000)
})
</script>

<template>
  <section class="court" aria-live="polite">
    <span class="kicker">{{ t('Family Court') }} · {{ room.round.value.index + 1 }}</span>
    <h1>{{ content.subject }}</h1>
    <p class="case-text">{{ content.prompt }}</p>
    <div class="roles">
      <label v-for="part in parts" :key="part">
        <span class="kicker">{{ part === 'accused' ? t('On trial') : t('Defense') }}</span>
        <b v-if="hearing.ballot || hearing.decision">{{ content.people?.find(p => p.id === hearing.roles[part])?.name }}</b>
        <template v-else>
          <select :class="part" :value="hearing.roles[part]" @change="replace(part, $event)">
            <option v-for="p in content.people" :key="p.id" :value="p.id"
              :disabled="withdrawn(p.id) || p.id === hearing.roles[part === 'accused' ? 'defense' : 'accused']">{{ p.name }}</option>
          </select>
          <small v-if="withdrawn(hearing.roles[part])" class="withdrawn">{{ t('Requested a substitute') }}</small>
        </template>
      </label>
    </div>
    <Verdict v-if="hearing.decision" :decision="hearing.decision" />
    <template v-else>
      <p v-if="hearing.ballot">{{ formatMessage(t('Jury votes · {count} of {total}'), { count: totals.guilty + totals.innocent + totals.pass, total: jurors.length }) }}<span v-if="voteSeconds != null" class="mono" aria-live="off"> · {{ t('Suggested time') }} {{ voteSeconds }} s</span></p>
      <p v-else-if="!canOpen">{{ t('Choose a substitute or skip this case. You need at least one juror.') }}</p>
      <template v-else>
        <p>{{ t('Invent an alibi. The defense speaks out loud. Change either name if someone passes or leaves.') }}</p>
        <strong class="mono" aria-live="off">{{ t('Oral defense') }} · {{ Math.floor(seconds / 60) }}:{{ String(seconds % 60).padStart(2, '0') }}</strong>
      </template>
      <div class="actions">
        <button type="button" class="btn btn-ghost skip-case" @click="closeCase(true)">{{ t('Skip case') }}</button>
        <button v-if="!hearing.ballot" type="button" class="btn btn-primary btn-lg open-jury" :disabled="!canOpen" @click="openBallot">{{ t('Open voting') }}</button>
        <button v-else type="button" class="btn btn-primary btn-lg rule" @click="closeCase()">{{ t('Announce verdict') }}</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.court { display: grid; gap: clamp(12px, 2vh, 24px); width: min(100%, 950px); margin: auto; text-align: center; font-size: clamp(17px, 1.5vw, 25px); overflow-wrap: anywhere; }
h1 { font-size: clamp(30px, 4.5vw, 64px); line-height: 1; }
.case-text { font-size: 1.25em; font-weight: 700; }
.roles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
label { display: grid; align-content: start; gap: 10px; border-radius: 18px; border: 2px solid currentColor; padding: 16px; background: #ffdfb7; color: #402037; box-shadow: 0 4px currentColor; }
label:last-child { color: #123c43; background: #a6e6db; }
.kicker { color: inherit; }
select { width: 100%; font: inherit; font-weight: 800; background: #fffbf3; border: 2px solid currentColor; border-radius: 10px; color: inherit; padding: 8px; }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
</style>
