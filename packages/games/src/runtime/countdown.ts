/** Reloj de la pantalla anfitriona. @author Sergio Vargas */
import { createStageSfx, type StageSfx } from '@doot-games/ui'
import { inject, onMounted, onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'

/** Alinea el siguiente tic con el cierre real, sin acumular retrasos ni recuperar tics perdidos. */
export function runCountdown(deadline: number, play: () => void, finish: () => void) {
  let timer: ReturnType<typeof setTimeout>
  /** Una vez por segundo, dos en los últimos diez y cuatro en los últimos tres. */
  function schedule() {
    const left = deadline - Date.now()
    if (left <= 0) return
    const interval = left > 10000 ? 1000 : left > 3000 ? 500 : 250
    const delay = left % interval || interval
    timer = setTimeout(() => {
      const remaining = deadline - Date.now()
      if (remaining <= 0) {
        if (remaining > -250) finish()
        return
      }
      const late = left - remaining - delay
      if (remaining > 150 && late >= 0 && late < 150) play()
      schedule()
    }, delay)
  }
  schedule()
  return () => clearTimeout(timer)
}

/** Desbloquea el audio con un gesto, también al volver a una partida o cambiar de juego. */
export function useStageClock(deadline: () => number | null | undefined, enabled: () => boolean) {
  const sfx = shallowRef<StageSfx | null>(null)
  /** Los navegadores pueden suspender el contexto hasta la primera interacción local. */
  function arm() {
    if (enabled()) sfx.value?.arm()
  }
  onMounted(() => {
    sfx.value = createStageSfx()
    sfx.value.setMuted(!enabled())
    window.addEventListener('pointerdown', arm)
    window.addEventListener('keydown', arm)
  })
  watch(enabled, (on) => {
    sfx.value?.setMuted(!on)
    if (on) arm()
  })
  watch([deadline, enabled, sfx], ([end, on, audio], _, cleanup) => {
    if (end && on && audio) cleanup(runCountdown(end, audio.tick, audio.timeUp))
  })
  onUnmounted(() => {
    window.removeEventListener('pointerdown', arm)
    window.removeEventListener('keydown', arm)
    sfx.value?.dispose()
  })
  return sfx
}

/** Reutiliza el sonido del anfitrión para los bloques que administran su propio reloj. */
export function useBlockClock(deadline: () => number | null) {
  const clock = inject<Ref<number | null>>('dootBlockClock', ref(null))
  watch(deadline, (end, _, cleanup) => {
    clock.value = end
    cleanup(() => { if (clock.value === end) clock.value = null })
  }, { immediate: true })
}

/** Da una referencia al jurado sin cerrar votos ni revelar respuestas automáticamente. */
export function useVoteClock(open: () => boolean) {
  const off = inject<Ref<boolean>>('dootTimersOff', ref(false))
  const deadline = ref<number | null>(null)
  const seconds = ref<number | null>(null)
  useBlockClock(() => deadline.value)
  watch(() => open() && !off.value, (active, _, cleanup) => {
    if (!active) return
    const end = Date.now() + 20000
    deadline.value = end
    seconds.value = 20
    const interval = setInterval(() => {
      seconds.value = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      if (!seconds.value) clearInterval(interval)
    }, 250)
    cleanup(() => {
      clearInterval(interval)
      deadline.value = null
      seconds.value = null
    })
  }, { immediate: true })
  return seconds
}
