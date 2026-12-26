/** Comparaciones por pareja, sin respuestas individuales en el resumen. @author Sergio Vargas */
import type { BlockResultsContext } from "@doot-games/sdk";
import type { DnaContent, DnaInput } from "./block";

export const MIN_SHARED = 5;
export const PASS = -1;
type Person = { id: string; name: string };
type Topic = { subject: string; matches: number; shared: number; rare: number };
export type Pair = { a: number; b: number; shared: number; matches: number; topics: Topic[] };
export type DnaRecap = { people: Person[]; pairs: Pair[] };

/** Los pases, las preguntas omitidas y las selecciones inexistentes no entran en la base. */
export function validChoice(c: DnaContent, choice: unknown): choice is number {
  return (
    typeof choice === "number" &&
    Number.isInteger(choice) &&
    choice >= 0 &&
    choice < c.options.length
  );
}

/** Cuenta las opciones sin exponer la relación entre cada persona y su respuesta. */
export function countsFor(content: DnaContent, inputs: Map<string, DnaInput>) {
  const counts = content.options.map(() => 0);
  for (const input of inputs.values()) {
    const choice = input?.choice;
    if (validChoice(content, choice)) counts[choice] = (counts[choice] ?? 0) + 1;
  }
  return counts;
}

/** Compara las proporciones exactas antes de redondear el porcentaje para la pantalla. */
export function compareShares(x: Pair, y: Pair) {
  return y.matches * x.shared - x.matches * y.shared;
}

/** Compara solo rondas válidas para las dos personas. Una respuesta poco común reúne a dos de al menos tres participantes. */
export function buildRecap({
  players,
  rounds,
  inputsFor,
}: BlockResultsContext<DnaContent, DnaInput>): DnaRecap {
  const people = players.map(({ id, name }) => ({ id, name }));
  const questions = rounds.map(({ index, content }) => {
    const inputs = inputsFor(index);
    const picks = players.map((p) => {
      const choice = inputs.get(p.id)?.choice;
      return p.joinedAtIndex <= index && validChoice(content, choice) ? choice : null;
    });
    const counts = content.options.map(() => 0);
    let total = 0;
    for (const pick of picks)
      if (pick !== null) {
        counts[pick] = (counts[pick] ?? 0) + 1;
        total++;
      }
    return { subject: content.subject, picks, counts, total };
  });
  const pairs: Pair[] = [];
  for (let a = 0; a < people.length; a++) {
    for (let b = a + 1; b < people.length; b++) {
      const topics = new Map<string, Topic>();
      let matches = 0;
      let shared = 0;
      for (const q of questions) {
        const left = q.picks[a];
        const right = q.picks[b];
        if (left == null || right == null) continue;
        shared++;
        const topic = topics.get(q.subject) ?? {
          subject: q.subject,
          matches: 0,
          shared: 0,
          rare: 0,
        };
        topic.shared++;
        if (left === right) {
          matches++;
          topic.matches++;
          if (q.total >= 3 && q.counts[left] === 2) topic.rare++;
        }
        topics.set(q.subject, topic);
      }
      pairs.push({
        a,
        b,
        shared,
        matches,
        topics:
          shared < MIN_SHARED
            ? []
            : [...topics.values()].sort((x, y) => y.rare - x.rare || y.matches - x.matches),
      });
    }
  }
  return { people, pairs };
}

/** Clasifica la vista de la sala o la del celular. Los empates comparten puesto, incluso con bases diferentes. */
export function board(recap: DnaRecap, me?: string | null) {
  /** Filtra después de asignar puestos para que el celular conserve la clasificación de la sala. */
  const visible = (p: Pair) => !me || recap.people[p.a]?.id === me || recap.people[p.b]?.id === me;
  const pending = recap.pairs.filter((p) => p.shared < MIN_SHARED && visible(p));
  const ready = recap.pairs.filter((p) => p.shared >= MIN_SHARED).sort(compareShares);
  let rank = 0;
  const ranked = ready.map((p, i) => {
    const previous = ready[i - 1];
    if (!previous || compareShares(p, previous) !== 0) rank = i + 1;
    return { ...p, rank, percent: Math.round((100 * p.matches) / p.shared) };
  });
  return { pending, ranked: ranked.filter(visible) };
}
