/** Banco del anfitrión para las partidas de trivia en español. @author Sergio Vargas */
import { guessBlock, parseMarkdownGame, seededShuffle } from '@doot-games/games'
import type { GameComposition, RoundInstance } from '@doot-games/sdk'
import source from '../templates/trivia-colombia.md?raw'

export const levels = ['Fácil', 'Intermedio', 'Difícil'] as const
export type ColombiaLevel = typeof levels[number] | 'mixed'
export { colombiaGames } from '@doot-games/games/catalog'
export const defaultQuizSize = 12
export const maxQuizSize = 40
type Card = ReturnType<typeof guessBlock.contentSchema.parse>

let bank: Card[] | undefined

/** Lee la plantilla solo al pedir el banco y conserva la clave original en el anfitrión. */
function questions() {
  bank ??= parseMarkdownGame(source).rounds.map(round => guessBlock.contentSchema.parse(round.content))
  return bank
}

/** Distribuye las preguntas de cada región a lo largo de las cuarenta posiciones del nivel. */
function byLevel(seed: string, level: string) {
  const cards = questions().filter(card => card.subject.endsWith(' · ' + level))
  const places = seededShuffle(seed + ':places')([...new Set(cards.map(card => card.subject.split(' · ')[0]!))].sort())
  return places.flatMap(place => {
    const subject = place + ' · ' + level
    const pile = seededShuffle(seed + subject)(cards.filter(card => card.subject === subject))
    return pile.map((card, i) => ({ card, order: i / pile.length }))
  }).sort((a, b) => a.order - b.order).map(item => item.card)
}

/** Alterna niveles y avanza en la misma baraja al repetir. El sorteo sobrevive a una recarga. */
export function drawColombia(seed: string, level: ColombiaLevel, size: number, offset = 0) {
  const piles = (level === 'mixed' ? [...levels] : [level]).map(name => byLevel(seed, name))
  // Cada nivel empieza con los cuatro destinos. Rótalos para variar también las partidas de tres.
  const deck = piles[0]!.flatMap((_, i) => piles.map((pile, j) => pile[i < 4 ? (i + j) % 4 : i]!))
  const count = Math.min(maxQuizSize, deck.length, Math.max(3, Math.trunc(size)))
  const start = Math.max(0, Math.trunc(offset)) % deck.length
  const hand = deck.concat(deck).slice(start, start + count)
  const shuffle = seededShuffle(seed + ':hand:' + offset)
  return shuffle(hand).map(card => {
    const options = seededShuffle(seed + ':options:' + offset + ':' + card.prompt)(card.options)
    return { ...card, options, correct: options.indexOf(card.options[card.correct]!) }
  })
}

// Variantes naturales para escribir la respuesta sin ver las opciones.
const aliases: Record<string, string[]> = {
  'Chocolate': ['Chocolate caliente'],
  'Ciclovía': ['La Ciclovía'],
  'El Dorado': ['Aeropuerto El Dorado', 'Aeropuerto Internacional El Dorado'],
  'Monserrate': ['Cerro de Monserrate'],
  'Tamal': ['Tamal tolimense'],
  'San Andrés': ['Isla de San Andrés'],
  'Joselito Carnaval': ['Joselito'],
  'Agua Caliente': ['Aguacaliente'],
  'Alicia Lafaurie Roncallo': ['Alicia Lafaurie'],
  'Hipogeos': ['Hipogeo'],
  'El Sisga': ['Embalse del Sisga', 'Represa del Sisga'],
  'Museo del Oro': ['Museo de Oro'],
  'Para comunicaciones por satélite': ['Comunicaciones por satélite', 'Comunicaciones satelitales', 'Telecomunicaciones', 'Comunicación satelital'],
  'Metropolitano Roberto Meléndez': ['Metropolitano', 'Estadio Metropolitano', 'Estadio Metropolitano Roberto Meléndez'],
  'Gabriel García Márquez': ['García Márquez', 'Gabo'],
  'Peso colombiano': ['Peso', 'Pesos', 'Pesos colombianos', 'COP'],
  'Cóndor de los Andes': ['Cóndor', 'Cóndor andino'],
  'Cartagena de Indias': ['Cartagena'],
  'Santa Cruz de Mompox': ['Mompox', 'Mompós'],
  '20 de julio': ['20', 'Veinte', 'Veinte de julio'],
  'Amarillo y rojo': ['Rojo y amarillo'],
  'El asesinato de Jorge Eliécer Gaitán': ['Asesinato de Gaitán', 'Muerte de Gaitán', 'Asesinato de Jorge Eliécer Gaitán', 'Jorge Eliécer Gaitán', 'Gaitán'],
  'Virgilio Barco': ['Biblioteca Virgilio Barco'],
  'Prisión': ['Cárcel', 'Penitenciaría'],
  'José Celestino Mutis': ['Mutis', 'Celestino Mutis'],
  'Muisca': ['Muiscas', 'Chibcha', 'Chibchas'],
  'Jorge Isaacs': ['Isaacs'],
  'Ruta Güecha': ['Güecha'],
  'Junior': ['Junior de Barranquilla', 'Atlético Junior'],
  'Marimba de chonta': ['Marimba'],
  'Wayuu': ['Wayú', 'Wayúu'],
  'Puente Pumarejo': ['Pumarejo', 'Puente Alberto Pumarejo'],
  'Termales': ['Aguas termales'],
  'Cundiboyacense': ['Altiplano cundiboyacense'],
  'La Puerta de Oro': ['Puerta de Oro de Colombia', 'La Puerta de Oro de Colombia'],
  'Serranía de Chiribiquete': ['Chiribiquete'],
  'Palma de cera': ['Palma de cera del Quindío'],
  'Sierra Nevada de Santa Marta': ['Sierra de Santa Marta'],
  'José Eustasio Rivera': ['Rivera'],
  'Fernando Botero': ['Botero'],
  'Benkos Biohó': ['Benkos Biojó', 'Benkos'],
  'La Lectura del Bando': ['Lectura del Bando', 'Bando'],
  'Fresa': ['Fresas'],
  'Guascas': ['Guasca'],
  'Shakira': ['Shakira Mebarak'],
  'Bocas de Ceniza': ['Bocas de Cenizas'],
  'Esthercita Forero': ['Esther Forero'],
}

/** Acepta artículos y nombres geográficos opcionales. Los años requieren coincidencia exacta. */
function accepted(label: string) {
  const short = label.replace(/^(El|La|Los|Las|Río|Batalla de) /, '')
  const answers = new Set([label, short, ...(aliases[label] ?? [])])
  if (['Orinoco', 'Magdalena', 'Amazonas'].includes(label)) answers.add('Río ' + label)
  if (['Pacífico', 'Caribe'].includes(label)) answers.add((label === 'Caribe' ? 'Mar ' : 'Océano ') + label)
  if (['Pisba', 'Guacheneque'].includes(label)) answers.add('Páramo de ' + label)
  if (label === 'Oriental') answers.add('Cordillera Oriental')
  return [...answers]
}

/** Conserva la mecánica del juego y sustituye únicamente la parte de preguntas de Responde o muere. */
export function colombiaGame(id: string, cards: Card[], base?: GameComposition): GameComposition {
  const title = !base || id === 'custom' || id === 'guess' ? 'Trivia de Colombia' : base.title + ' · Colombia'
  if (id === 'quiz-or-die' && base) {
    const first = base.rounds[0]!
    const questions = cards.slice(0, 20).map(card => ({
      cat: card.subject, q: card.prompt, a: card.options.map(o => o.label), c: card.correct,
    }))
    return { ...base, rounds: [{ ...first, content: { ...first.content as object, questions, qPerGame: questions.length } }] }
  }
  const rounds = cards.map((card, i): RoundInstance => {
    const { subject, prompt, options, correct } = card
    const fields = { subject, prompt, image: '' }
    if (id === 'type-the-answer') {
      const answers = accepted(options[correct]!.label)
      return { block: 'answer', content: { ...fields, answers, fuzzy: !/\d/.test(answers[0]!), timer: 30 } }
    }
    if (id === 'buzzer' || id === 'what-you-didnt-know')
      return { block: 'buzzer', content: { ...fields, options, correct, points: (i + 1) * 100, timer: 20 } }
    if (id === 'wager') return { block: 'wager', content: { ...fields, options, correct, timer: 25 } }
    return { block: 'guess', content: card }
  })
  return { ...base, title, rounds }
}
