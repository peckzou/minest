// Draggable name cards that fly to slots (minest): the shared body of the timeline and sentence-build kinds. The pure
// part is placeSession (a card goes into a slot or it does not); CardLayer is the pointer and the animation.
// No DOM at import time.

import type { ActResult, Session } from '@/school/activity';
import { drawChip } from './controls';
import { clamp, rng } from './ink';

export type PlaceAction = { type: 'place'; card: number; slot: number };
export interface PlaceState {
  /** The slot of each card, or -1. */
  slotOf: number[];
  /** The card in each slot, or -1. */
  cardIn: number[];
  misses: number;
}

/** Cards and slots are numbered 0..n-1; `fits(card, slot)` says whether the card belongs in the slot. */
export function placeSession(n: number, fits: (card: number, slot: number) => boolean): Session<PlaceAction, PlaceState> {
  const state: PlaceState = { slotOf: new Array<number>(n).fill(-1), cardIn: new Array<number>(n).fill(-1), misses: 0 };
  return {
    state,
    get done() {
      return state.slotOf.every((s) => s >= 0);
    },
    act(a): ActResult {
      if (a.type !== 'place' || !Number.isInteger(a.card) || !Number.isInteger(a.slot)) return 'ignored';
      if (a.card < 0 || a.card >= n || a.slot < 0 || a.slot >= n) return 'ignored';
      if (state.slotOf[a.card]! >= 0 || state.cardIn[a.slot]! >= 0) return 'ignored';
      if (!fits(a.card, a.slot)) {
        state.misses++;
        return 'miss';
      }
      state.slotOf[a.card] = a.slot;
      state.cardIn[a.slot] = a.card;
      return 'ok';
    },
  };
}

/** Card i goes into slot i: the solution of a place session whose cards are numbered in the right order. */
export const placeInOrder = (n: number): PlaceAction[] => Array.from({ length: n }, (_, i) => ({ type: 'place', card: i, slot: i }));

/** A seeded shuffle of 0..n-1 that is never the identity (for n of 2 or more). */
export function shuffled(n: number, seed: number): number[] {
  const r = rng(seed * 31 + n);
  const a = Array.from({ length: n }, (_, i) => i);
  for (let tries = 0; tries < 20; tries++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    if (a.some((v, i) => v !== i)) break;
  }
  return a;
}

export interface XY {
  x: number;
  y: number;
}

export interface CardLayerOpts {
  count: number;
  label(i: number): string;
  cardW: number;
  cardH: number;
  home(i: number, w: number): XY;
  slot(j: number, w: number): XY;
  slotCount: number;
  /** How near (px) the card centre must come to a slot centre to be dropped there. */
  slotHit: number;
  /** The slot a card sits in, or -1. */
  placedAt(i: number): number;
  drop(card: number, slot: number): ActResult;
}

export class CardLayer {
  private readonly o: CardLayerOpts;
  private readonly p: XY[] = [];
  private held = -1;
  private grab: XY = { x: 0, y: 0 };
  private ptr: XY = { x: 0, y: 0 };
  private shakeCard = -1;
  private shakeT = 0;
  constructor(o: CardLayerOpts, w: number) {
    this.o = o;
    for (let i = 0; i < o.count; i++) this.p.push({ ...o.home(i, w) });
  }

  get holding(): number {
    return this.held;
  }

  /** Is the pointer on a card that is still in the tray? Starts the drag. */
  down(x: number, y: number): boolean {
    for (let i = this.o.count - 1; i >= 0; i--) {
      if (this.o.placedAt(i) >= 0) continue;
      const q = this.p[i]!;
      if (Math.abs(x - q.x) <= this.o.cardW / 2 + 4 && Math.abs(y - q.y) <= this.o.cardH / 2 + 4) {
        this.held = i;
        this.grab = { x: x - q.x, y: y - q.y };
        this.ptr = { x, y };
        return true;
      }
    }
    return false;
  }

  move(x: number, y: number): void {
    this.ptr = { x, y };
  }

  /** Drops the held card: returns the result of the drop, or null when it was not on a slot (it flies home). */
  up(w: number): { card: number; slot: number; result: ActResult } | null {
    const card = this.held;
    this.held = -1;
    if (card < 0) return null;
    const q = this.p[card]!;
    let best = -1;
    let bd = this.o.slotHit;
    for (let j = 0; j < this.o.slotCount; j++) {
      const s = this.o.slot(j, w);
      const d = Math.hypot(q.x - s.x, q.y - s.y);
      if (d <= bd) {
        bd = d;
        best = j;
      }
    }
    if (best < 0) return null;
    const result = this.o.drop(card, best);
    if (result === 'miss') {
      this.shakeCard = card;
      this.shakeT = 1;
    }
    return { card, slot: best, result };
  }

  update(dt: number, w: number): void {
    this.shakeT = Math.max(0, this.shakeT - dt * 2.5);
    for (let i = 0; i < this.o.count; i++) {
      const q = this.p[i]!;
      const at = this.o.placedAt(i);
      const t = this.held === i ? { x: this.ptr.x - this.grab.x, y: this.ptr.y - this.grab.y } : at >= 0 ? this.o.slot(at, w) : this.o.home(i, w);
      const k = clamp(dt * (this.held === i ? 30 : 14), 0, 1);
      q.x += (t.x - q.x) * k;
      q.y += (t.y - q.y) * k;
    }
  }

  /** Draws every card; the held one last. `style(i)` may colour a card. */
  draw(c: CanvasRenderingContext2D, style: (i: number) => { fill?: string; good?: boolean } = () => ({})): void {
    const order = Array.from({ length: this.o.count }, (_, i) => i).sort((a, b) => Number(a === this.held) - Number(b === this.held));
    for (const i of order) {
      const q = this.p[i]!;
      const sh = this.shakeCard === i ? Math.sin(this.shakeT * 28) * this.shakeT * 7 : 0;
      drawChip(c, q.x + sh, q.y, this.o.cardW, this.o.label(i), { h: this.o.cardH, lift: this.held === i, ...style(i) });
    }
  }
}
