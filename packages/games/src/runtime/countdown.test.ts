/** Comprueba la aceleración y el cierre del reloj sin reproducir sonido. @author Sergio Vargas */
import { afterEach, expect, it, vi } from 'vitest'
import { runCountdown } from './countdown'

afterEach(() => { vi.useRealTimers() })

it('sincroniza el tic a 1, 2 y 4 pulsos por segundo y se detiene al vencer', () => {
  vi.useFakeTimers()
  const tick = vi.fn()
  const end = vi.fn()
  runCountdown(Date.now() + 12000, tick, end)
  vi.advanceTimersByTime(2000)
  expect(tick).toHaveBeenCalledTimes(2)
  vi.advanceTimersByTime(7000)
  expect(tick).toHaveBeenCalledTimes(16)
  vi.advanceTimersByTime(2999)
  expect(tick).toHaveBeenCalledTimes(27)
  expect(end).not.toHaveBeenCalled()
  vi.advanceTimersByTime(5000)
  expect(end).toHaveBeenCalledTimes(1)
  expect(tick).toHaveBeenCalledTimes(27)
})

it('al reanudar usa el plazo real y al cerrar antes de tiempo cancela el sonido', () => {
  vi.useFakeTimers()
  const tick = vi.fn()
  const end = vi.fn()
  const stop = runCountdown(Date.now() + 4210, tick, end)
  vi.advanceTimersByTime(210)
  expect(tick).toHaveBeenCalledOnce()
  stop()
  runCountdown(Date.now() - 1, tick, end)
  vi.advanceTimersByTime(6000)
  expect(tick).toHaveBeenCalledOnce()
  expect(end).not.toHaveBeenCalled()
})
