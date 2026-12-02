// memory-flip (minest): face-down cards, two for each pair (a word and its partner). Tap a card and it flips over;
// tap a second one. A pair that belongs together stays up and turns green; any other pair flips back after a moment.

import { isStrings, type ActResult, type Session } from '@/school/activity';
import { drawCaption, fitText } from '../controls';
import { clamp, inkCircle, inkRect, inkText, INK, PALETTE } from '../ink';
import { shuffled } from '../cards';
import { mountScene } from '../scene';
import type { ActivityContext, MountableKind, Mounted } from '../types';

export interface MemoryFlipSpec {
  kind: 'memory-flip';
  /** Each pair: two labels that belong together. */
  pairs: [string, string][];
  /** The labels are the thing to learn (Chinese characters, pinyin, Chinese words): never translated. */
  raw?: boolean;
  caption?: string;
}

/** Card 2i and card 2i + 1 are the two sides of pair i. */
export type MemoryFlipAction = { type: 'flip'; card: number };
export interface MemoryFlipState {
  /** The cards face up and not matched (0, 1 or 2). */
  up: number[];
  matched: boolean[];
  misses: number;
}

function validate(p: MemoryFlipSpec): string | null {
  if (!Array.isArray(p.pairs) || p.pairs.length < 3 || p.pairs.length > 6) return 'pairs: 3 to 6';
  if (!p.pairs.every((q) => isStrings(q, 2) && q.length === 2)) return 'each pair is two labels';
  const all = p.pairs.flat();
  if (new Set(all).size !== all.length) return 'labels must all differ';
  return null;
}

function create(p: MemoryFlipSpec): Session<MemoryFlipAction, MemoryFlipState> {
  const n = p.pairs.length * 2;
  const state: MemoryFlipState = { up: [], matched: new Array<boolean>(n).fill(false), misses: 0 };
  return {
    state,
    get done() {
      return state.matched.every(Boolean);
    },
    act(a): ActResult {
      if (a.type !== 'flip' || !Number.isInteger(a.card) || a.card < 0 || a.card >= n || state.matched[a.card] || state.up.includes(a.card)) return 'ignored';
      if (state.up.length === 2) state.up = [];
      state.up.push(a.card);
      if (state.up.length < 2) return 'ok';
      if (Math.floor(state.up[0]! / 2) === Math.floor(state.up[1]! / 2)) {
        for (const c of state.up) state.matched[c] = true;
        state.up = [];
        return 'ok';
      }
      state.misses++;
      return 'miss';
    },
  };
}

const solve = (p: MemoryFlipSpec): MemoryFlipAction[] => p.pairs.flatMap((_, i) => [{ type: 'flip' as const, card: 2 * i }, { type: 'flip' as const, card: 2 * i + 1 }]);

const SHOW = 0.9;

function mount(host: HTMLElement, p: MemoryFlipSpec, ctx: ActivityContext): Mounted {
  const n = p.pairs.length * 2;
  const cap = p.caption ?? '翻开两张，找出一对';
  const cols = 4;
  const rows = Math.ceil(n / cols);
  const H = 56 + rows * 78 + 10;
  return mountScene(host, H, cap, ctx, (api) => {
    const session = create(p);
    const slotOf = shuffled(n, p.pairs[0]![0].length + n); // slotOf[position] = card
    const label = (card: number): string => p.pairs[Math.floor(card / 2)]![card % 2]!;
    const face = new Array<number>(n).fill(0); // 0 face down, 1 face up (animated)
    const pop = new Array<number>(n).fill(0);
    let hideAt = Infinity;
    let clock = 0;
    const cell = (w: number, pos: number) => {
      const gap = 8;
      const cw = Math.min(110, Math.floor((w - 16 - gap * (cols - 1)) / cols));
      const x0 = (w - (cw * cols + gap * (cols - 1))) / 2;
      return { x: x0 + (pos % cols) * (cw + gap), y: 54 + Math.floor(pos / cols) * 78, w: cw, h: 68 };
    };
    return {
      draw(c, w, _h, dt, t) {
        clock = t;
        drawCaption(c, cap, w, INK);
        const st = session.state;
        const hidden = t >= hideAt;
        for (let pos = 0; pos < n; pos++) {
          const card = slotOf[pos]!;
          const isUp = st.matched[card] || (st.up.includes(card) && !(hidden && st.up.length === 2));
          face[card] = clamp(face[card]! + (isUp ? dt * 6 : -dt * 6), 0, 1);
          if (st.matched[card]) pop[card] = Math.min(1, pop[card]! + dt * 3);
          const b = cell(w, pos);
          const sx = Math.abs(Math.cos(face[card]! * Math.PI));
          const lift = st.matched[card] ? Math.sin(pop[card]! * Math.PI) * 6 : 0;
          const showFace = face[card]! > 0.5;
          c.save();
          c.translate(b.x + b.w / 2, b.y + b.h / 2 - lift);
          c.scale(Math.max(0.03, sx), 1);
          const hw = b.w / 2;
          const hh = b.h / 2;
          c.fillStyle = showFace ? (st.matched[card] ? '#dff1cf' : PALETTE.white) : PALETTE.magic;
          c.beginPath();
          c.roundRect(-hw, -hh, b.w, b.h, 8);
          c.fill();
          inkRect(c, -hw, -hh, b.w, b.h, { width: 2.2, seed: pos + 3, wobble: 0.8, color: st.matched[card] ? PALETTE.leafDark : INK });
          if (showFace) fitText(c, label(card), 0, 1, b.w - 10, { size: 17, raw: p.raw });
          else {
            inkCircle(c, 0, 0, 14, { width: 1.6, seed: pos + 9, color: 'rgba(58,47,42,0.5)' });
            inkText(c, '?', 0, 1, { size: 18, color: 'rgba(58,47,42,0.55)' });
          }
          c.restore();
        }
      },
      pointer: {
        down(x, y) {
          const w = api.stage.w;
          for (let pos = 0; pos < n; pos++) {
            const b = cell(w, pos);
            if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
              const r = session.act({ type: 'flip', card: slotOf[pos]! });
              if (r === 'miss') {
                hideAt = clock + SHOW;
                api.miss();
              } else if (r === 'ok') {
                if (session.done) api.win(b.x + b.w / 2, b.y + b.h / 2);
              }
              return false;
            }
          }
          return false;
        },
        move() {},
        up() {},
      },
    };
  });
}

export const memoryFlip: MountableKind<MemoryFlipSpec, MemoryFlipAction, MemoryFlipState> = { id: 'memory-flip', validate, create, solve, mount };
