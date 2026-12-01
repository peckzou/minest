// The contract of an interactive skill (minest; not part of upstream Little City). Pure: no DOM, so every kind's
// rules run in Node tests.
//
// A skill shows a short lesson and an activity: something animated that the player works with the pointer. The
// activity is data, `{ kind, ...params }`. A kind (src/ui/school/activities/kinds/<id>.ts) knows how to check the
// params, how to play them as a small state machine (a Session), and how to draw and listen to the pointer.
// To add a skill, add one entry to a file in ./skills. To add a kind, add one file in kinds/ and one line in
// src/ui/school/activities/index.ts.

/** `kind` names a registered kind; the other keys are that kind's params. */
export interface ActivitySpec {
  kind: string;
  [param: string]: unknown;
}

export interface Skill {
  id: string;
  name: string;
  icon: string;
  /** One or two sentences shown above the activity. */
  lesson: string;
  activity: ActivitySpec;
}

/** What an action did: it moved the state on, it was a wrong try, or nothing happened. */
export type ActResult = 'ok' | 'miss' | 'ignored';

/** A play of one activity as a state machine. */
export interface Session<A, S = unknown> {
  /** Applies one action of the player. A wrong try is a 'miss' and may change the state (a count) or not. */
  act(action: A): ActResult;
  readonly state: S;
  readonly done: boolean;
}

/** The rules of one kind of activity, with the params typed as `P` and the player's actions as `A`. */
export interface ActivityKind<P, A, S = unknown> {
  id: string;
  /** null when the params are usable (and the activity can be won), otherwise what is wrong, in English. */
  validate(p: P): string | null;
  create(p: P): Session<A, S>;
  /** A sequence of actions that wins from a fresh session. Tests replay it: no skill may be unsolvable. */
  solve(p: P): A[];
}

/** Is the value a finite number within [min, max]? For validate() functions, which get params of unknown shape. */
export function isNum(v: unknown, min = -Infinity, max = Infinity): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

/** Is it a list of `min` or more strings? */
export function isStrings(v: unknown, min = 1): v is string[] {
  return Array.isArray(v) && v.length >= min && v.every((x) => typeof x === 'string' && x.length > 0);
}
