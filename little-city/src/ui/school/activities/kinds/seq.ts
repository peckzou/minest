// seq (minest): a few activities played one after the other, as one skill. A single tap, slider or menu can be won by
// trying every option; two or more different stages in a row, each with its own target, take a little reasoning. Each
// stage is a spec of another kind. A miss in any stage is a miss of the skill. The action of a stage is wrapped as
// `{ i: stage index, a: the action }`.

import { type ActResult, type ActivitySpec, type Session } from '@/school/activity';
import { getKind } from '../registry';
import type { ActivityContext, MountableKind, Mounted } from '../types';

export interface SeqSpec {
  kind: 'seq';
  /** 2 to 4 stages, each the spec of a registered kind other than seq. */
  stages: ActivitySpec[];
}

export interface SeqAction {
  i: number;
  a: unknown;
}
export interface SeqState {
  /** The stage being played; equals the number of stages when done. */
  stage: number;
  total: number;
}

function validate(p: SeqSpec): string | null {
  if (!Array.isArray(p.stages) || p.stages.length < 2 || p.stages.length > 4) return 'stages: 2 to 4 specs';
  for (const [i, s] of p.stages.entries()) {
    const kind = s && s.kind !== 'seq' ? getKind(s.kind) : undefined;
    if (!kind) return `stage ${i + 1}: unknown kind`;
    const why = kind.validate(s);
    if (why) return `stage ${i + 1}: ${why}`;
  }
  return null;
}

function create(p: SeqSpec): Session<SeqAction, SeqState> {
  const subs = p.stages.map((s) => getKind(s.kind)!.create(s));
  const state: SeqState = { stage: 0, total: p.stages.length };
  return {
    state,
    get done() {
      return state.stage >= state.total;
    },
    act(a): ActResult {
      if (a.i !== state.stage || !subs[a.i]) return 'ignored';
      const r = subs[a.i]!.act(a.a);
      if (subs[a.i]!.done) state.stage++;
      return r;
    },
  };
}

function solve(p: SeqSpec): SeqAction[] {
  return p.stages.flatMap((s, i) => getKind(s.kind)!.solve(s).map((a) => ({ i, a })));
}

function mount(host: HTMLElement, p: SeqSpec, ctx: ActivityContext): Mounted {
  let dead = false;
  let cur: Mounted | null = null;
  const play = (i: number): void => {
    cur?.destroy();
    cur = null;
    if (dead) return;
    const s = p.stages[i]!;
    cur = getKind(s.kind)!.mount(host, s, {
      ...ctx,
      onDone: () => {
        if (i + 1 < p.stages.length) queueMicrotask(() => play(i + 1));
        else ctx.onDone();
      },
    });
  };
  play(0);
  return {
    destroy() {
      dead = true;
      cur?.destroy();
      cur = null;
    },
  };
}

export const seq: MountableKind<SeqSpec, SeqAction, SeqState> = { id: 'seq', validate, create, solve, mount };
