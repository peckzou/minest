// food-web (minest): animals and plants sit on the paper. Drag from one to another to draw the arrow of energy,
// from the one that is eaten to the one that eats it. A right arrow stays and bright energy dots run along it; a
// wrong arrow (or one the wrong way round) is a miss. Draw every arrow of the web.

import { isNum, type ActResult, type Session } from '@/school/activity';
import { inkCircle, inkLine, inkText, INK, PALETTE } from '../ink';
import { drawCaption, fitText } from '../controls';
import { mountScene } from '../scene';
import type { ActivityContext, MountableKind, Mounted } from '../types';
import { dashedRing } from '../widgets';

export interface WebNode {
  name: string;
  icon: string;
  /** Place on the paper, 0 to 1. */
  x: number;
  y: number;
}

export interface FoodWebSpec {
  kind: 'food-web';
  nodes: WebNode[];
  /** [eaten, eater] pairs, as node indexes: the energy goes from the first to the second. */
  edges: [number, number][];
  caption?: string;
}

export type FoodWebAction = { type: 'link'; from: number; to: number };
export interface FoodWebState {
  linked: boolean[];
}

function validate(p: FoodWebSpec): string | null {
  if (!Array.isArray(p.nodes) || p.nodes.length < 3 || p.nodes.length > 7) return 'nodes: 3 to 7';
  for (const n of p.nodes) if (!n || typeof n.name !== 'string' || !n.name || typeof n.icon !== 'string' || !isNum(n.x, 0, 1) || !isNum(n.y, 0, 1)) return 'a node needs name, icon, x, y';
  if (!Array.isArray(p.edges) || p.edges.length < 2) return 'edges: at least 2';
  const seen = new Set<string>();
  for (const e of p.edges) {
    if (!Array.isArray(e) || e.length !== 2 || !Number.isInteger(e[0]) || !Number.isInteger(e[1]) || e[0] < 0 || e[1] < 0 || e[0] >= p.nodes.length || e[1] >= p.nodes.length || e[0] === e[1]) return 'bad edge';
    const key = `${e[0]}>${e[1]}`;
    if (seen.has(key)) return 'duplicate edge';
    seen.add(key);
  }
  return null;
}

function create(p: FoodWebSpec): Session<FoodWebAction, FoodWebState> {
  const state: FoodWebState = { linked: p.edges.map(() => false) };
  return {
    state,
    get done() {
      return state.linked.every(Boolean);
    },
    act(a): ActResult {
      const n = p.nodes.length;
      if (a.type !== 'link' || !Number.isInteger(a.from) || !Number.isInteger(a.to) || a.from < 0 || a.to < 0 || a.from >= n || a.to >= n || a.from === a.to) return 'ignored';
      const i = p.edges.findIndex((e) => e[0] === a.from && e[1] === a.to);
      if (i < 0) return 'miss';
      if (state.linked[i]) return 'ignored';
      state.linked[i] = true;
      return 'ok';
    },
  };
}

function solve(p: FoodWebSpec): FoodWebAction[] {
  return p.edges.map(([from, to]) => ({ type: 'link', from, to }));
}

const H = 310;
const R = 22;

function arrow(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width: number, seed: number): void {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const sx = x1 + Math.cos(a) * (R + 2);
  const sy = y1 + Math.sin(a) * (R + 2);
  const ex = x2 - Math.cos(a) * (R + 5);
  const ey = y2 - Math.sin(a) * (R + 5);
  inkLine(c, sx, sy, ex, ey, { color, width, seed, wobble: 0.8 });
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(ex + Math.cos(a) * 3, ey + Math.sin(a) * 3);
  c.lineTo(ex - Math.cos(a - 0.5) * 11, ey - Math.sin(a - 0.5) * 11);
  c.lineTo(ex - Math.cos(a + 0.5) * 11, ey - Math.sin(a + 0.5) * 11);
  c.closePath();
  c.fill();
}

function mount(host: HTMLElement, p: FoodWebSpec, ctx: ActivityContext): Mounted {
  return mountScene(host, H, p.caption ?? '画出能量的箭头', ctx, (api) => {
    const session = create(p);
    let from = -1;
    let ptr = { x: 0, y: 0 };
    let hover = -1;
    let top = 40;
    const at = (w: number, i: number): { x: number; y: number } => ({ x: 40 + p.nodes[i]!.x * (w - 80), y: top + 28 + p.nodes[i]!.y * (H - top - 78) });
    const nodeAt = (w: number, x: number, y: number): number => {
      for (let i = 0; i < p.nodes.length; i++) {
        const q = at(w, i);
        if (Math.hypot(q.x - x, q.y - y) <= R + 10) return i;
      }
      return -1;
    };
    let width = 480;
    return {
      draw(c, w, _h, _dt, t) {
        width = w;
        top = drawCaption(c, p.caption ?? '画出能量的箭头', w);
        p.edges.forEach(([a, b], i) => {
          if (!session.state.linked[i]) return;
          const qa = at(w, a);
          const qb = at(w, b);
          arrow(c, qa.x, qa.y, qb.x, qb.y, PALETTE.leafDark, 3.2, i + 3);
          const len = Math.hypot(qb.x - qa.x, qb.y - qa.y);
          for (let k = 0; k < 3; k++) {
            const f = (t * 0.7 + k / 3) % 1;
            inkCircle(c, qa.x + (qb.x - qa.x) * f, qa.y + (qb.y - qa.y) * f, len > 0 ? 3.4 : 0, { fill: PALETTE.yellow, width: 1.2, seed: k + i });
          }
        });
        if (from >= 0) {
          const q = at(w, from);
          c.save();
          c.setLineDash([6, 5]);
          arrow(c, q.x, q.y, ptr.x, ptr.y, PALETTE.red, 2.6, 99);
          c.restore();
        }
        p.nodes.forEach((n, i) => {
          const q = at(w, i);
          const bob = Math.sin(t * 2 + i * 1.7) * 1.6;
          const lit = i === from || (from >= 0 && i === hover);
          inkCircle(c, q.x, q.y + bob, R, { fill: lit ? PALETTE.yellow : PALETTE.white, width: 2.4, seed: i * 5 + 1 });
          inkText(c, n.icon, q.x, q.y + bob + 1, { size: 22 });
          fitText(c, n.name, q.x, q.y + R + 14, 74, { size: 13 });
          if (from < 0 && !session.done) dashedRing(c, q.x, q.y + bob, R + 7, t + i, INK);
        });
      },
      pointer: {
        down(x, y) {
          const i = nodeAt(width, x, y);
          if (i < 0) return false;
          from = i;
          ptr = { x, y };
          return true;
        },
        move(x, y, dragging) {
          ptr = { x, y };
          if (dragging) hover = nodeAt(width, x, y);
        },
        up(x, y) {
          const to = nodeAt(width, x, y);
          const a = from;
          from = -1;
          hover = -1;
          if (a < 0 || to < 0 || to === a) return;
          const r = session.act({ type: 'link', from: a, to });
          if (r === 'miss') api.miss();
          else if (r === 'ok' && session.done) {
            const q = at(width, to);
            api.win(q.x, q.y);
          }
        },
      },
    };
  });
}

export const foodWeb: MountableKind<FoodWebSpec, FoodWebAction, FoodWebState> = { id: 'food-web', validate, create, solve, mount };
