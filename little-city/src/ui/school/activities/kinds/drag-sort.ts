// drag-sort (minest): drag cards into the right order, or into the right zones. Cards glide to their place.
//   order: { cards in the right order, start: the order they begin in }
//   zones: { zones: names, cards: [{ label, zone }] }; a card dropped on the wrong zone flies back.

import { isNum, isStrings, type ActResult, type Session } from '@/school/activity';
import { clamp, FONT, GOOD, inkLine, inkRect, inkText, INK, lerp, PALETTE, BAD } from '../ink';
import { mountScene } from '../scene';
import type { ActivityContext, MountableKind, Mounted } from '../types';

export type DragSortSpec = {
  kind: 'drag-sort';
  caption?: string;
} & (
  | { mode: 'order'; cards: string[]; start: number[] }
  | { mode: 'zones'; zones: string[]; cards: { label: string; zone: number }[] }
);

export type DragSortAction = { type: 'move'; card: number; to: number } | { type: 'drop'; card: number; zone: number };

/** order mode: `order[position]` is a card index. zones mode: `zone[card]` is the zone it sits in, or -1. */
export interface DragSortState {
  order: number[];
  zone: number[];
  misses: number;
}

function validate(p: DragSortSpec): string | null {
  if (p.mode === 'order') {
    if (!isStrings(p.cards, 3) || p.cards.length > 7) return 'order needs 3 to 7 cards';
    if (new Set(p.cards).size !== p.cards.length) return 'cards must differ';
    const s = p.start;
    if (!Array.isArray(s) || s.length !== p.cards.length || new Set(s).size !== s.length || !s.every((v) => isNum(v, 0, p.cards.length - 1) && Number.isInteger(v))) return 'start must be an order of the cards';
    if (s.every((v, i) => v === i)) return 'start is already in order';
    return null;
  }
  if (p.mode === 'zones') {
    if (!isStrings(p.zones, 2) || p.zones.length > 4) return 'zones needs 2 to 4 names';
    if (!Array.isArray(p.cards) || p.cards.length < 3 || p.cards.length > 10) return 'zones needs 3 to 10 cards';
    for (const c of p.cards) if (!isStrings([c.label]) || !isNum(c.zone, 0, p.zones.length - 1) || !Number.isInteger(c.zone)) return 'a card is incomplete';
    for (let z = 0; z < p.zones.length; z++) if (!p.cards.some((c) => c.zone === z)) return `zone ${z} gets no card`;
    return null;
  }
  return 'mode must be order or zones';
}

function create(p: DragSortSpec): Session<DragSortAction, DragSortState> {
  const n = p.cards.length;
  const state: DragSortState = {
    order: p.mode === 'order' ? p.start.slice() : p.cards.map((_, i) => i),
    zone: p.cards.map(() => -1),
    misses: 0,
  };
  return {
    state,
    get done() {
      return p.mode === 'order' ? state.order.every((v, i) => v === i) : state.zone.every((z, i) => z === (p.cards[i] as { zone: number }).zone);
    },
    act(a): ActResult {
      if (p.mode === 'order') {
        if (a.type !== 'move' || !Number.isInteger(a.card) || a.card < 0 || a.card >= n) return 'ignored';
        const from = state.order.indexOf(a.card);
        const to = clamp(Math.round(a.to), 0, n - 1);
        if (from === to) return 'ignored';
        state.order.splice(from, 1);
        state.order.splice(to, 0, a.card);
        return 'ok';
      }
      if (a.type !== 'drop' || !Number.isInteger(a.card) || a.card < 0 || a.card >= n || state.zone[a.card] !== -1) return 'ignored';
      if ((p.cards[a.card] as { zone: number }).zone !== a.zone) {
        state.misses++;
        return 'miss';
      }
      state.zone[a.card] = a.zone;
      return 'ok';
    },
  };
}

function solve(p: DragSortSpec): DragSortAction[] {
  if (p.mode === 'order') {
    // Selection sort with moves: put card 0 first, then card 1 second, and so on.
    return p.cards.map((_, i): DragSortAction => ({ type: 'move', card: i, to: i }));
  }
  return p.cards.map((c, i): DragSortAction => ({ type: 'drop', card: i, zone: c.zone }));
}

// ---------- drawing

interface Chip {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where it glides to. */
  tx: number;
  ty: number;
  wob: number;
}

const ROW = 40;

function mount(host: HTMLElement, p: DragSortSpec, ctx: ActivityContext): Mounted {
  const n = p.cards.length;
  const isOrder = p.mode === 'order';
  const height = isOrder ? 20 + n * ROW + 10 : 290;
  const labels = p.mode === 'order' ? p.cards : p.cards.map((c) => c.label);
  return mountScene(host, height, p.caption ?? labels.join(', '), ctx, (api) => {
    const session = create(p);
    const chips: Chip[] = labels.map(() => ({ x: 0, y: 0, w: 120, h: 32, tx: 0, ty: 0, wob: 0 }));
    let ready = false;
    let held = -1;
    let gx = 0;
    let gy = 0;
    let overZone = -1;
    let pulse = 0;
    let flash = -1;
    let flashT = 0;
    let grabX = 0;
    let grabY = 0;

    const widths = (c: CanvasRenderingContext2D): void => {
      c.font = `700 14px ${FONT}`;
      labels.forEach((l, i) => {
        chips[i]!.w = isOrder ? 0 : Math.ceil(c.measureText(l).width) + 26;
      });
    };
    const zoneRect = (w: number, z: number): [number, number, number, number] => {
      const zs = (p as Extract<DragSortSpec, { mode: 'zones' }>).zones.length;
      const zw = (w - 24 - (zs - 1) * 10) / zs;
      return [12 + z * (zw + 10), 150, zw, 130];
    };
    /** Where each chip belongs right now. */
    const layout = (w: number): void => {
      if (isOrder) {
        const slots = session.state.order;
        // While a card is held, the others close up around the gap it would leave at its hovered position.
        let hoverPos = -1;
        if (held >= 0) hoverPos = clamp(Math.round((gy - 23) / ROW), 0, n - 1);
        const others = slots.filter((c) => c !== held);
        others.forEach((c, k) => {
          const pos = held >= 0 ? (k >= hoverPos ? k + 1 : k) : k;
          const ch = chips[c]!;
          ch.w = w - 90;
          ch.tx = 56;
          ch.ty = 20 + pos * ROW + 3;
        });
        if (held >= 0) {
          const ch = chips[held]!;
          ch.w = w - 90;
        }
        return;
      }
      const zp = p as Extract<DragSortSpec, { mode: 'zones' }>;
      // Unplaced cards wrap in the tray at the top; placed ones stack in their zone.
      let x = 14;
      let y = 12;
      const inZone: number[] = zp.zones.map(() => 0);
      const rowX: number[] = zp.zones.map(() => 0);
      zp.cards.forEach((_, i) => {
        const ch = chips[i]!;
        const z = session.state.zone[i]!;
        if (z >= 0) {
          const [zx, zy, zw] = zoneRect(w, z);
          if (rowX[z]! + ch.w + 6 > zw - 10 && rowX[z]! > 0) {
            rowX[z] = 0;
            inZone[z]!++;
          }
          ch.tx = zx + 8 + rowX[z]!;
          ch.ty = zy + 34 + inZone[z]! * 34;
          rowX[z]! += ch.w + 6;
        } else if (i !== held) {
          if (x + ch.w > w - 12 && x > 14) {
            x = 14;
            y += 38;
          }
          ch.tx = x;
          ch.ty = y;
          x += ch.w + 8;
        }
      });
    };

    const hit = (x: number, y: number): number => {
      for (let i = chips.length - 1; i >= 0; i--) {
        const ch = chips[i]!;
        if (!isOrder && session.state.zone[i]! >= 0) continue;
        if (x >= ch.x && x <= ch.x + ch.w && y >= ch.y && y <= ch.y + ch.h) return i;
      }
      return -1;
    };

    return {
      draw(c, w, h, dt) {
        if (!ready) {
          widths(c);
          layout(w);
          for (const ch of chips) {
            ch.x = ch.tx;
            ch.y = ch.ty;
          }
          ready = true;
        }
        layout(w);
        pulse += dt;
        flashT = Math.max(0, flashT - dt);
        const k = 1 - Math.pow(0.0001, dt);
        if (!isOrder) {
          const zp = p as Extract<DragSortSpec, { mode: 'zones' }>;
          inkLine(c, 12, 140, w - 12, 140, { seed: 5, width: 1.4, color: 'rgba(58,47,42,0.4)' });
          zp.zones.forEach((name, z) => {
            const [zx, zy, zw, zh] = zoneRect(w, z);
            inkRect(c, zx, zy, zw, zh, { seed: 60 + z, fill: overZone === z ? 'rgba(255,217,110,0.55)' : 'rgba(255,255,255,0.55)', width: 2.2 });
            inkText(c, name, zx + zw / 2, zy + 16, { size: 13 });
          });
        } else {
          for (let i = 0; i < n; i++) inkText(c, String(i + 1), 28, 20 + i * ROW + 19, { size: 15, color: 'rgba(58,47,42,0.6)' });
          if (p.caption) inkText(c, p.caption, w - 12, h - 8, { size: 11, align: 'right', weight: 600, color: 'rgba(58,47,42,0.55)' });
        }
        // Chips glide; the held one follows the pointer.
        const order = [...chips.keys()].sort((a, b) => (a === held ? 1 : 0) - (b === held ? 1 : 0));
        for (const i of order) {
          const ch = chips[i]!;
          if (i === held) {
            ch.x = gx;
            ch.y = gy;
          } else {
            ch.x = lerp(ch.x, ch.tx, k);
            ch.y = lerp(ch.y, ch.ty, k);
          }
          const placed = isOrder ? session.done : session.state.zone[i]! >= 0;
          const bad = flash === i && flashT > 0;
          const lift = i === held ? 3 + Math.sin(pulse * 8) : 0;
          if (i === held) {
            c.fillStyle = 'rgba(58,47,42,0.18)';
            c.beginPath();
            c.roundRect(ch.x + 3, ch.y + 5, ch.w, ch.h, 8);
            c.fill();
          }
          inkRect(c, ch.x, ch.y - lift, ch.w, ch.h, { seed: 100 + i, width: 2, fill: bad ? PALETTE.red : placed ? '#bfe6bf' : i === held ? PALETTE.yellow : PALETTE.white, color: placed && !isOrder ? GOOD : bad ? BAD : INK });
          inkText(c, labels[i]!, ch.x + ch.w / 2, ch.y - lift + ch.h / 2 + 1, { size: 14 });
        }
      },
      pointer: {
        down(x, y) {
          const i = hit(x, y);
          if (i < 0) return false;
          held = i;
          gx = chips[i]!.x;
          gy = chips[i]!.y;
          // Keep the grab point under the finger.
          grabX = x - gx;
          grabY = y - gy;
          return true;
        },
        move(x, y, dragging) {
          if (!dragging || held < 0) return;
          gx = x - grabX;
          gy = y - grabY;
          if (!isOrder) {
            overZone = zoneAt(x, y);
          }
        },
        up(x, y) {
          if (held < 0) return;
          const card = held;
          held = -1;
          if (isOrder) {
            const to = clamp(Math.round((y - grabY - 23) / ROW), 0, n - 1);
            session.act({ type: 'move', card, to });
            if (session.done) api.win(api.stage.w / 2, height / 2);
          } else {
            const z = zoneAt(x, y);
            overZone = -1;
            if (z >= 0) {
              const r = session.act({ type: 'drop', card, zone: z });
              if (r === 'miss') {
                flash = card;
                flashT = 0.5;
                api.miss();
              } else if (session.done) api.win(api.stage.w / 2, 215);
            }
          }
        },
      },
    };
    function zoneAt(x: number, y: number): number {
      if (isOrder) return -1;
      const zp = p as Extract<DragSortSpec, { mode: 'zones' }>;
      for (let z = 0; z < zp.zones.length; z++) {
        const [zx, zy, zw, zh] = zoneRect(api.stage.w, z);
        if (x >= zx && x <= zx + zw && y >= zy && y <= zy + zh) return z;
      }
      return -1;
    }
  });
}

export const dragSort: MountableKind<DragSortSpec, DragSortAction, DragSortState> = { id: 'drag-sort', validate, create, solve, mount };
