// What the panel needs from an activity kind that draws itself (minest). The pure rules are in
// src/school/activity.ts; a kind adds `mount`.

import type { ActivityKind, ActivitySpec } from '@/school/activity';

export interface ActivityContext {
  /** The player solved it; called once, after the celebration. */
  onDone(): void;
  /** A wrong try. */
  onMiss(): void;
  /** prefers-reduced-motion: skip the long animations. */
  reduceMotion: boolean;
  lang: 'zh' | 'en';
}

export interface Mounted {
  /** Stops the animation loop, removes the listeners and the nodes. Safe to call twice. */
  destroy(): void;
}

/** A kind with its drawing. `any` is the spec params type of each kind, checked by its own validate(). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface MountableKind<P = any, A = any, S = any> extends ActivityKind<P, A, S> {
  mount(host: HTMLElement, spec: P, ctx: ActivityContext): Mounted;
}

/** The params of a spec: the spec itself, typed by the kind. */
export type SpecOf<P> = P & ActivitySpec;
