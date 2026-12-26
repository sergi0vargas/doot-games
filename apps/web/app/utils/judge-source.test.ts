import { describe, expect, it } from 'vitest'
import { drawBlock, fillBlock, getBlock, getPlugin, guessBlock, quipBlock, voteBlock } from '@doot-games/games'
import { judgeSourceError } from './judge-source'

/**
 * Recupera los bloques que deben existir en el catálogo de prueba.
 * @author Sergio Vargas
 */
function requiredBlock(game: string, kind: string) {
  const plugin = getPlugin(game)
  const block = plugin && getBlock(plugin, kind)
  if (!block) throw Error(`Falta el bloque ${kind} en ${game}`)
  return block
}
const collectBlock = requiredBlock('custom', 'collect')
const src = (block: { defaultContent: () => unknown }) => ({
  block: block as never,
  content: block.defaultContent(),
})

describe('judgeSourceError', () => {
  /** No enlazar una segunda lectura a la primera. @author Sergio Vargas */
  it('requires a confirmed writing round for anonymous stories', () => {
    expect(judgeSourceError('whowrote', src(requiredBlock('who-wrote-that', 'anecdote')))).toBe('')
    expect(judgeSourceError('whowrote', src(requiredBlock('who-wrote-that', 'whowrote')))).toMatch(/writing round/)
  })

  /** La votación necesita tríos completos con una mentira marcada. @author Sergio Vargas */
  it('requires a writing round with three statements', () => {
    expect(judgeSourceError('findlie', src(requiredBlock('two-truths', 'truthwrite')))).toBe('')
    expect(judgeSourceError('findlie', src(quipBlock))).toMatch(/three statements/)
  })

  it('accepts the recipe pairs', () => {
    expect(judgeSourceError('vote', src(quipBlock))).toBe('')
    expect(judgeSourceError('vote', src(fillBlock))).toBe('')
    expect(judgeSourceError('split', src(fillBlock))).toBe('')
    expect(judgeSourceError('drawvote', src(drawBlock))).toBe('')
    expect(judgeSourceError('photovote', src(collectBlock))).toBe('')
  })

  it('flags a vote left on a Guess after its writing round was deleted', () => {
    expect(judgeSourceError('vote', src(guessBlock))).toMatch(/no written answers/)
  })

  it('flags a judge built on another judge, and a gallery on the wrong kind', () => {
    expect(judgeSourceError('vote', src(voteBlock))).toMatch(/another voting round/)
    expect(judgeSourceError('drawvote', src(quipBlock))).toMatch(/drawing/)
    expect(
      judgeSourceError('photovote', {
        block: collectBlock as never,
        content: { kind: 'text', prompt: '' },
      }),
    ).toMatch(/photo/)
  })

  it('never flags a judge kind it does not know', () => {
    expect(judgeSourceError('wavelength', src(guessBlock))).toBe('')
  })
})
