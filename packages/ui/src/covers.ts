/**
 * The flagship cover-art map: game id -> the shipped cover under
 * `apps/web/public/covers`. The ONE source of truth, used by GameCover (the
 * card art) and the web app's SEO composable (og:image), so the card and the
 * social share can never drift. Hand-made covers first; the rest are generated
 * by scripts/gen-covers.mjs (re-run it after an art change).
 */
export const FLAGSHIP_COVERS: Record<string, string> = {
  'quiz-or-die': '/covers/quiz-or-die.jpg',
  'circuit-cypher': '/covers/circuit-cypher.jpg',
  'open-mic': '/covers/open-mic.jpg',
  'quip-clash': '/covers/quip-clash.jpg',
  'mad-libs': '/covers/mad-libs.jpg',
  'split-room': '/covers/split-room.jpg',
  'fib-finder': '/covers/fib-finder.jpg',
  'sketch-spot': '/covers/sketch-spot.jpg',
  'what-you-didnt-know': '/covers/what-you-didnt-know.jpg',
  backronym: '/covers/backronym.jpg',
  hivemind: '/covers/hivemind.jpg',
  'family-court': '/covers/family-court.jpg',
  'two-truths': '/covers/two-truths.jpg',
  'family-dna': '/covers/family-dna.jpg',
  'who-wrote-that': '/covers/who-wrote-that.jpg',
  'family-awards': '/covers/family-awards.jpg',
  'know-me': '/covers/know-me.jpg',
  'most-likely': '/covers/most-likely.jpg',
  ballpark: '/covers/ballpark.jpg',
  faker: '/covers/faker.jpg',
  'truth-or-share': '/covers/truth-or-share.jpg',
  'type-the-answer': '/covers/type-the-answer.jpg',
  'would-you-rather': '/covers/would-you-rather.jpg',
  'tier-list': '/covers/tier-list.jpg',
  'over-under': '/covers/over-under.jpg',
  categories: '/covers/categories.jpg',
  survey: '/covers/survey.jpg',
  spectrum: '/covers/spectrum.jpg',
  wager: '/covers/wager.jpg',
  'story-chain': '/covers/story-chain.jpg',
  'doodle-chain': '/covers/doodle-chain.jpg',
  wavelength: '/covers/wavelength.jpg',
  bingo: '/covers/bingo.jpg',
  'call-it': '/covers/call-it.jpg',
  'retro-arcade': '/covers/retro-arcade.jpg',
  'pit-party': '/covers/pit-party.jpg',
}

/** Solo las portadas incluidas en Doot tienen variantes locales. @author Sergio Vargas */
export function localizedCover(url: string, language: string): string {
  if (language !== 'es-CO') return url
  if (url === '/og.png') return '/og-co.png'
  return Object.values(FLAGSHIP_COVERS).includes(url) ? url.replace('/covers/', '/covers/es-CO/') : url
}
