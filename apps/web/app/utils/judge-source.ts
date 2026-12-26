/**
 * Can a judge round actually build its options from the round it points at?
 *
 * A judge round (vote, split, fibvote, drawvote, photovote, accuse) builds from an
 * earlier round, by default the one right above it. Delete the writing round of a
 * Quip + Vote pair and the vote quietly re-binds to whatever is now above it (a Guess,
 * say), saves fine, and plays an empty gallery. This names the mismatch so the editor
 * can flag it. Deliberately conservative: a judge kind it doesn't know is never
 * flagged, so a valid game can't be blocked from saving. Pure.
 */

/** The bits of a block this rule reads. */
export interface SourceBlock {
  kind: string
  derive?: unknown
  toVoteText?: unknown
  emptyInput: (content: never) => unknown
}

const TEXT_JUDGES = new Set(['vote', 'split', 'fibvote'])

function inputKeys(block: SourceBlock, content: unknown): string[] {
  try {
    const fresh = block.emptyInput(content as never)
    return fresh && typeof fresh === 'object' ? Object.keys(fresh) : []
  } catch {
    return []
  }
}

/** '' when `source` can feed a `judgeKind` round, else what is wrong with it. */
export function judgeSourceError(
  judgeKind: string,
  source: { block: SourceBlock | undefined; content: unknown },
): string {
  const b = source.block
  if (!b) return ''
  // Cada votación necesita su propio formato de escritura confirmada. Autor Sergio Vargas.
  if (judgeKind === 'findlie') {
    return b.kind === 'truthwrite' ? '' : 'Place this vote after the round where everyone writes three statements.'
  }
  if (judgeKind === 'whowrote') {
    return b.kind === 'anecdote' ? '' : 'Place this after a writing round. The host can review or skip each story before showing it.'
  }
  if (TEXT_JUDGES.has(judgeKind)) {
    if (b.derive) return 'This round builds on another voting round. Put a writing round (Quip or Fill) right above it.'
    if (b.toVoteText || inputKeys(b, source.content).includes('text')) return ''
    return 'This round builds on the round above it, which has no written answers to vote on. Put a writing round (Quip or Fill) above it, or delete this round.'
  }
  if (judgeKind === 'drawvote') {
    return inputKeys(b, source.content).includes('strokes') ? '' : 'This round needs a drawing round right above it.'
  }
  if (judgeKind === 'photovote') {
    return inputKeys(b, source.content).includes('media')
      ? ''
      : 'This round needs a photo-sharing round right above it.'
  }
  if (judgeKind === 'accuse') {
    return b.kind === 'faker' ? '' : 'This round needs a Faker round right above it.'
  }
  return ''
}
