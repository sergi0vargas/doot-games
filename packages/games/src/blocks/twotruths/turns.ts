/** Gestiona los turnos privados y el recuento de Dos verdades y una mentira. @author Sergio Vargas */
import { z, type DeriveContext } from "@doot-games/sdk";
import { maskText, type FilterTier } from "../../runtime/contentFilter";

export const LIMIT = 110;
export const PASS = -1;
export type Draft = { lines: string[]; lie: number | null; pass: boolean };
export type Ballot = { turnId: string; choice: number | null };
type Player = { id: string; name: string };
type Entry = { author: Player; lines: string[]; lie: number };
type Outcome = { lie: number; counts: number[]; fooled: number; hits: number };
export type Turn = {
  turnId: string;
  author: Player;
  items: { label: string }[];
  number: number;
  total: number;
  outcome?: Outcome;
};
type Ledger = { entries: Entry[]; index: number; points: Record<string, number>; revealed: number };
export type Voting = { prompt: string; channel?: string; voters?: string[]; ledger?: Ledger };

/** Ninguna posición se interpreta como mentira hasta que el autor la marque. */
export function blankDraft(): Draft {
  return { lines: ["", "", ""], lie: null, pass: false };
}

/** Rechaza frases equivalentes tras normalizar mayúsculas, espacios y acentos combinados. */
export function distinct(lines: string[]) {
  return (
    new Set(lines.map((line) => line.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase()))
      .size === 3
  );
}
const submission = z.object({
  lines: z.array(z.string().trim().min(1).max(LIMIT)).length(3).refine(distinct),
  lie: z.number().int().min(0).max(2),
  pass: z.literal(false),
});

/** La misma regla se aplica al confirmar en el celular y al recoger los envíos en la sala. */
export function complete(input: Draft) {
  return input?.pass === true || submission.safeParse(input).success;
}

/** Baraja cada afirmación con su marca. Solo el anfitrión recibe la lista y las soluciones. */
export function prepareTurns(
  { content, sources, players, shuffle }: DeriveContext<Voting>,
  channel: string,
) {
  const source = sources[0];
  const eligible = players.filter((p) => source && p.joinedAtIndex <= source.index);
  const entries: Entry[] = [];
  for (const { id, name } of eligible) {
    const parsed = submission.safeParse(source?.inputs.get(id));
    if (!parsed.success) continue;
    const { lines, lie } = parsed.data;
    const mixed = shuffle(lines.map((line, i) => ({ line, invented: i === lie })));
    entries.push({
      author: { id, name },
      lines: mixed.map((item) => item.line),
      lie: mixed.findIndex((item) => item.invented),
    });
  }
  const publish = { prompt: content.prompt, channel, voters: eligible.map((p) => p.id) };
  const local: Voting = {
    ...publish,
    ledger: { entries: shuffle(entries), index: 0, points: {}, revealed: 0 },
  };
  return { publish, local };
}

/** Construye por lista explícita los datos públicos. Nunca copia la clave del registro privado. */
export function publicTurn(content: Voting, filter: FilterTier): Turn | undefined {
  const ledger = content.ledger;
  const entry = ledger?.entries[ledger.index];
  if (!ledger || !entry) return;
  return {
    turnId: `${content.channel}-${ledger.index}`,
    author: entry.author,
    number: ledger.index + 1,
    total: ledger.entries.length,
    items: entry.lines.map((line) => ({ label: maskText(line, filter) })),
  };
}

/** Cuenta confirmaciones de este turno, incluidos los pases. Excluye al autor y los votos inválidos. */
export function votesFor(content: Voting, turn: Turn, inputs: Map<string, Ballot>) {
  const votes = new Map<string, number>();
  for (const id of content.voters ?? []) {
    const input = inputs.get(id);
    if (id === turn.author.id || input?.turnId !== turn.turnId) continue;
    const choice = input.choice;
    if (typeof choice === "number" && Number.isInteger(choice) && choice >= PASS && choice < 3)
      votes.set(id, choice);
  }
  return votes;
}

/** Consume cada turno una sola vez. Saltarlo descarta sus votos y mantiene la clave en privado. */
export function finishTurn(
  content: Voting,
  turn: Turn,
  inputs: Map<string, Ballot>,
  skip = false,
): Turn | undefined {
  const ledger = content.ledger;
  const entry = ledger?.entries[ledger.index];
  if (
    !ledger ||
    !entry ||
    turn.turnId !== `${content.channel}-${ledger.index}` ||
    entry.author.id !== turn.author.id
  )
    return;
  ledger.index++;
  if (skip) return;
  const counts = [0, 0, 0];
  let hits = 0;
  let fooled = 0;
  for (const [pid, choice] of votesFor(content, turn, inputs)) {
    if (choice === PASS) continue;
    counts[choice] = (counts[choice] ?? 0) + 1;
    const correct = choice === entry.lie;
    const winner = correct ? pid : entry.author.id;
    ledger.points[winner] = (ledger.points[winner] ?? 0) + 1;
    if (correct) hits++;
    else fooled++;
  }
  ledger.revealed++;
  return { ...turn, outcome: { lie: entry.lie, counts, fooled, hits } };
}
