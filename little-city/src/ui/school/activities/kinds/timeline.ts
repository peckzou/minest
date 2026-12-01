// timeline (minest): events, oldest first in the params, are shuffled in a tray. Drag each onto the time axis, which runs
// from early (top) to late (bottom). A card in its place pops its year; a card in the wrong place flies back.

import type { Session } from '@/school/activity';
import { CardLayer, placeInOrder, placeSession, shuffled, type PlaceAction, type PlaceState } from '../cards';
import { drawCaption, fitText } from '../controls';
import { easeOutBack, inkCircle, inkLine, inkText, INK, PALETTE } from '../ink';
import { mountScene } from '../scene';
import type { ActivityContext, MountableKind, Mounted } from '../types';

export interface TimelineSpec {
  kind: 'timeline';
  /** From the earliest to the latest. */
  events: { name: string; year: string }[];
  caption?: string;
}

function validate(p: TimelineSpec): string | null {
  if (!Array.isArray(p.events) || p.events.length < 3 || p.events.length > 5) return 'events: 3 to 5';
  if (!p.events.every((e) => typeof e?.name === 'string' && e.name.length > 0 && typeof e.year === 'string' && e.year.length > 0)) return 'each event needs a name and a year';
  return null;
}

const create = (p: TimelineSpec): Session<PlaceAction, PlaceState> => placeSession(p.events.length, (card, slot) => card === slot);
const solve = (p: TimelineSpec): PlaceAction[] => placeInOrder(p.events.length);

const H = 296;
const AXIS_X = 34;
const ROW0 = 66;
const ROW = 36;

function mount(host: HTMLElement, p: TimelineSpec, ctx: ActivityContext): Mounted {
  const n = p.events.length;
  return mountScene(host, H, p.caption ?? '把事件拖到时间轴上', ctx, (api) => {
    const session = create(p);
    const order = shuffled(n, p.events[0]!.name.length + n);
    const cardW = (w: number): number => Math.min(112, Math.floor((w - 24) / 3));
    const slotAt = (j: number, w: number) => ({ x: AXIS_X + 20 + cardW(w) / 2, y: ROW0 + j * ROW });
    const homeAt = (i: number, w: number) => {
      const k = order.indexOf(i);
      const cw = cardW(w);
      return { x: w / 2 + ((k % 3) - 1) * (cw + 6), y: 246 + Math.floor(k / 3) * 34 };
    };
    const w0 = api.stage.w;
    const popT = new Array<number>(n).fill(-1);
    const layer = new CardLayer(
      {
        count: n,
        label: (i) => p.events[i]!.name,
        cardW: cardW(w0),
        cardH: 28,
        home: homeAt,
        slot: slotAt,
        slotCount: n,
        slotHit: 26,
        placedAt: (i) => session.state.slotOf[i]!,
        drop: (card, slot) => session.act({ type: 'place', card, slot }),
      },
      w0,
    );
    return {
      draw(c, w, _h, dt, t) {
        drawCaption(c, p.caption ?? '把事件拖到时间轴上', w, INK);
        layer.update(dt, w);
        // The axis, with a drop of time flowing down it.
        const y0 = ROW0 - 22;
        const y1 = ROW0 + (n - 1) * ROW + 22;
        inkLine(c, AXIS_X, y0, AXIS_X, y1, { width: 3, seed: 3 });
        inkLine(c, AXIS_X - 6, y1 - 8, AXIS_X, y1, { width: 3, seed: 4 });
        inkLine(c, AXIS_X + 6, y1 - 8, AXIS_X, y1, { width: 3, seed: 5 });
        const f = (t * 0.35) % 1;
        inkCircle(c, AXIS_X, y0 + (y1 - y0) * f, 4, { fill: PALETTE.yellow, width: 1.4, seed: 8 });
        inkText(c, '早', AXIS_X, y0 - 8, { size: 12 });
        inkText(c, '晚', AXIS_X, y1 + 10, { size: 12 });
        for (let j = 0; j < n; j++) {
          const s = slotAt(j, w);
          const filled = session.state.cardIn[j]! >= 0;
          inkCircle(c, AXIS_X, s.y, 6, { fill: filled ? PALETTE.leaf : PALETTE.white, width: 2, seed: j + 20 });
          if (!filled) {
            c.save();
            c.setLineDash([4, 4]);
            c.lineDashOffset = -t * 10;
            c.strokeStyle = 'rgba(58,47,42,0.5)';
            c.lineWidth = 1.4;
            c.strokeRect(s.x - cardW(w) / 2, s.y - 15, cardW(w), 30);
            c.restore();
          } else {
            if (popT[j]! < 0) popT[j] = 0;
            popT[j] = popT[j]! + dt;
            const k = easeOutBack(popT[j]! * 2.5);
            c.save();
            c.translate(s.x + cardW(w) / 2 + 12, s.y);
            c.scale(k, k);
            fitText(c, p.events[j]!.year, 0, 0, w - (s.x + cardW(w) / 2 + 16), { size: 14, align: 'left', color: PALETTE.leafDark });
            c.restore();
          }
        }
        layer.draw(c, (i) => ({ good: session.state.slotOf[i]! >= 0, fill: session.state.slotOf[i]! >= 0 ? '#eaf6dc' : undefined }));
      },
      pointer: {
        down: (x, y) => layer.down(x, y),
        move: (x, y) => layer.move(x, y),
        up: () => {
          const r = layer.up(api.stage.w);
          if (!r) return;
          if (r.result === 'miss') api.miss();
          else if (r.result === 'ok' && session.done) api.win(AXIS_X, ROW0 + (n - 1) * ROW);
        },
      },
    };
  });
}

export const timeline: MountableKind<TimelineSpec, PlaceAction, PlaceState> = { id: 'timeline', validate, create, solve, mount };
