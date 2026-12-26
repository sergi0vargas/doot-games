/** Reparto, papeletas y fallo de cada caso. @author Sergio Vargas */
import type { ScorePlayer } from "@doot-games/sdk";
export type Role = "accused" | "defense";
export type Roles = Record<Role, string>;
type Person = { id: string; name: string };
export type Ruling = "guilty" | "innocent" | "tie" | "empty" | "skipped";
export type Decision = { guilty: number; innocent: number; pass: number; ruling: Ruling };
export type CaseFile = {
  subject: string;
  prompt: string;
  people?: Person[];
  channel?: string;
  roles?: Roles;
  decision?: Decision;
};
export type Hearing = { roles: Roles; ballot?: string; decision?: Decision };
export type Ballot = { id: string; choice: "guilty" | "innocent" | "pass" | "withdraw" };
export const verdicts: Record<Ruling, string> = {
  guilty: "Guilty! The only sentence is a round of applause.",
  innocent: "Innocent! The investigation now turns to the houseplants.",
  tie: "A tie! The jury blames an invisible twin.",
  empty: "No votes. The jury went out for ice cream.",
  skipped: "Case dismissed. On to the next mystery!",
};

/** Identificador distinto para cada audiencia y votación, incluso en redes locales sin HTTPS. */
export function courtId() {
  return crypto.getRandomValues(new Uint32Array(3)).join("-");
}

/** Fija el reparto por identificador para que el grupo rote aunque se repitan los nombres. */
export function seatCourt(
  { subject, prompt }: CaseFile,
  players: ScorePlayer[],
  index: number,
): CaseFile {
  const people = players
    .filter((p) => p.joinedAtIndex <= index)
    .sort((a, b) => a.joinedAtIndex - b.joinedAtIndex || a.id.localeCompare(b.id))
    .map(({ id, name }) => ({ id, name }));
  const roles = {
    accused: people[index % people.length]?.id ?? "",
    defense: people[(index + 1) % people.length]?.id ?? "",
  };
  return { subject, prompt, people, roles, channel: `court-${courtId()}` };
}

/** Solo votan quienes se inscribieron a tiempo y no intervienen en la defensa. */
export function jury(file: CaseFile, roles: Roles) {
  return (file.people ?? []).filter((p) => p.id !== roles.accused && p.id !== roles.defense);
}

/** Vota una vez cada integrante del jurado actual. Los pases no inclinan el fallo. */
export function decide(file: CaseFile, hearing: Hearing, inputs: Map<string, Ballot>): Decision {
  let guilty = 0;
  let innocent = 0;
  let pass = 0;
  if (hearing.ballot) {
    for (const { id } of jury(file, hearing.roles)) {
      const vote = inputs.get(id);
      if (vote?.id !== hearing.ballot) continue;
      if (vote.choice === "guilty") guilty++;
      if (vote.choice === "innocent") innocent++;
      if (vote.choice === "pass") pass++;
    }
  }
  const ruling = !hearing.ballot
    ? "skipped"
    : !guilty && !innocent
      ? "empty"
      : guilty === innocent
        ? "tie"
        : guilty > innocent
          ? "guilty"
          : "innocent";
  return { guilty, innocent, pass, ruling };
}
