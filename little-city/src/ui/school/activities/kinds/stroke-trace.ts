// stroke-trace (minest): a character or a shape sits as a pale ghost on a practice grid. Trace its strokes in the right
// order and the right direction: the next stroke shows a moving dot from where it starts, the later ones are numbered.
// A stroke you trace right is inked by a brush that sweeps along it; a stroke that is right but out of turn is a miss.
// Strokes are in a unit square, y down, in writing order (the standard order for Chinese characters).

import { type ActResult, type Session } from '@/school/activity';
import { drawCaption, fitText } from '../controls';
import { clamp, easeOutCubic, inkCircle, inkText, INK, PALETTE } from '../ink';
import { mountScene } from '../scene';
import type { ActivityContext, MountableKind, Mounted } from '../types';
import { L, T } from '@/school/i18n-en';

type Pt = [number, number];
interface StrokeDef {
  name: string;
  pts: Pt[];
}

const ring = (n: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => [0.5 + 0.32 * Math.sin((i / n) * Math.PI * 2), 0.5 - 0.32 * Math.cos((i / n) * Math.PI * 2)] as Pt);

/** Stroke names: 横 horizontal, 竖 vertical, 撇 left-falling, 捺 right-falling, 横折 horizontal then down, 竖折 down then right. */
export const GLYPHS: Record<string, StrokeDef[]> = {
  十: [{ name: '横', pts: [[0.12, 0.5], [0.88, 0.5]] }, { name: '竖', pts: [[0.5, 0.1], [0.5, 0.9]] }],
  三: [{ name: '横', pts: [[0.25, 0.2], [0.75, 0.2]] }, { name: '横', pts: [[0.32, 0.5], [0.68, 0.5]] }, { name: '横', pts: [[0.14, 0.8], [0.86, 0.8]] }],
  人: [{ name: '撇', pts: [[0.5, 0.12], [0.42, 0.55], [0.16, 0.9]] }, { name: '捺', pts: [[0.42, 0.45], [0.6, 0.7], [0.86, 0.9]] }],
  大: [{ name: '横', pts: [[0.12, 0.38], [0.88, 0.38]] }, { name: '撇', pts: [[0.5, 0.38], [0.4, 0.62], [0.15, 0.9]] }, { name: '捺', pts: [[0.5, 0.38], [0.6, 0.62], [0.85, 0.9]] }],
  口: [{ name: '竖', pts: [[0.22, 0.22], [0.22, 0.78]] }, { name: '横折', pts: [[0.22, 0.22], [0.78, 0.22], [0.78, 0.78]] }, { name: '横', pts: [[0.22, 0.78], [0.78, 0.78]] }],
  日: [{ name: '竖', pts: [[0.28, 0.1], [0.28, 0.9]] }, { name: '横折', pts: [[0.28, 0.1], [0.72, 0.1], [0.72, 0.9]] }, { name: '横', pts: [[0.28, 0.5], [0.72, 0.5]] }, { name: '横', pts: [[0.28, 0.9], [0.72, 0.9]] }],
  田: [{ name: '竖', pts: [[0.18, 0.18], [0.18, 0.82]] }, { name: '横折', pts: [[0.18, 0.18], [0.82, 0.18], [0.82, 0.82]] }, { name: '横', pts: [[0.18, 0.5], [0.82, 0.5]] }, { name: '竖', pts: [[0.5, 0.18], [0.5, 0.82]] }, { name: '横', pts: [[0.18, 0.82], [0.82, 0.82]] }],
  木: [{ name: '横', pts: [[0.12, 0.35], [0.88, 0.35]] }, { name: '竖', pts: [[0.5, 0.1], [0.5, 0.9]] }, { name: '撇', pts: [[0.5, 0.38], [0.4, 0.62], [0.14, 0.88]] }, { name: '捺', pts: [[0.5, 0.38], [0.6, 0.62], [0.86, 0.88]] }],
  山: [{ name: '竖', pts: [[0.5, 0.12], [0.5, 0.88]] }, { name: '竖折', pts: [[0.18, 0.4], [0.18, 0.84], [0.82, 0.84]] }, { name: '竖', pts: [[0.82, 0.4], [0.82, 0.84]] }],
  王: [{ name: '横', pts: [[0.2, 0.2], [0.8, 0.2]] }, { name: '横', pts: [[0.28, 0.48], [0.72, 0.48]] }, { name: '竖', pts: [[0.5, 0.2], [0.5, 0.84]] }, { name: '横', pts: [[0.14, 0.84], [0.86, 0.84]] }],
  中: [{ name: '竖', pts: [[0.18, 0.32], [0.18, 0.7]] }, { name: '横折', pts: [[0.18, 0.32], [0.82, 0.32], [0.82, 0.7]] }, { name: '横', pts: [[0.18, 0.7], [0.82, 0.7]] }, { name: '竖', pts: [[0.5, 0.1], [0.5, 0.9]] }],
  square: [{ name: '上边', pts: [[0.2, 0.2], [0.8, 0.2]] }, { name: '右边', pts: [[0.8, 0.2], [0.8, 0.8]] }, { name: '下边', pts: [[0.8, 0.8], [0.2, 0.8]] }, { name: '左边', pts: [[0.2, 0.8], [0.2, 0.2]] }],
  triangle: [{ name: '左边', pts: [[0.5, 0.14], [0.16, 0.84]] }, { name: '底边', pts: [[0.16, 0.84], [0.84, 0.84]] }, { name: '右边', pts: [[0.84, 0.84], [0.5, 0.14]] }],
  circle: [{ name: '圆', pts: ring(24) }],
};

export interface StrokeTraceSpec {
  kind: 'stroke-trace';
  /** A key of GLYPHS: a character or square, triangle, circle. */
  glyph: string;
  caption?: string;
}

export type StrokeTraceAction = { type: 'stroke'; stroke: number };
export interface StrokeTraceState {
  /** Which strokes are inked. */
  inked: boolean[];
  /** The number of the stroke to write now (the stroke count when finished). */
  next: number;
  misses: number;
}

function validate(p: StrokeTraceSpec): string | null {
  return GLYPHS[p.glyph] ? null : `glyph: one of ${Object.keys(GLYPHS).join(' ')}`;
}

function create(p: StrokeTraceSpec): Session<StrokeTraceAction, StrokeTraceState> {
  const n = GLYPHS[p.glyph]!.length;
  const state: StrokeTraceState = { inked: new Array<boolean>(n).fill(false), next: 0, misses: 0 };
  return {
    state,
    get done() {
      return state.next >= n;
    },
    act(a): ActResult {
      if (a.type !== 'stroke' || !Number.isInteger(a.stroke) || a.stroke < 0 || a.stroke >= n || state.next >= n || state.inked[a.stroke]) return 'ignored';
      if (a.stroke !== state.next) {
        state.misses++;
        return 'miss';
      }
      state.inked[a.stroke] = true;
      state.next++;
      return 'ok';
    },
  };
}

const solve = (p: StrokeTraceSpec): StrokeTraceAction[] => GLYPHS[p.glyph]!.map((_, i) => ({ type: 'stroke', stroke: i }));

function distToSeg(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const u = l2 === 0 ? 0 : clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1);
  return Math.hypot(p[0] - (a[0] + u * dx), p[1] - (a[1] + u * dy));
}
const distToPath = (p: Pt, path: Pt[]): number => path.reduce((m, a, i) => (i === 0 ? m : Math.min(m, distToSeg(p, path[i - 1]!, a))), Infinity);

/** Points along a path at equal spacing, `n` of them. */
export function sample(path: Pt[], n: number): Pt[] {
  const lens = path.map((a, i) => (i === 0 ? 0 : Math.hypot(a[0] - path[i - 1]![0], a[1] - path[i - 1]![1])));
  const total = lens.reduce((a, b) => a + b, 0);
  const out: Pt[] = [];
  for (let k = 0; k < n; k++) {
    let d = (k / (n - 1)) * total;
    for (let i = 1; i < path.length; i++) {
      if (d <= lens[i]! || i === path.length - 1) {
        const u = lens[i]! === 0 ? 0 : clamp(d / lens[i]!, 0, 1);
        out.push([path[i - 1]![0] + (path[i]![0] - path[i - 1]![0]) * u, path[i - 1]![1] + (path[i]![1] - path[i - 1]![1]) * u]);
        break;
      }
      d -= lens[i]!;
    }
  }
  return out;
}

/**
 * How well a traced path follows a stroke: the mean distance from the stroke to the trace, in unit squares, or null when
 * it starts or ends too far from the stroke's ends, wanders off, or leaves part of the stroke uncovered.
 */
export function matchScore(trace: Pt[], stroke: Pt[]): number | null {
  if (trace.length < 2) return null;
  const s0 = stroke[0]!;
  const s1 = stroke[stroke.length - 1]!;
  const t0 = trace[0]!;
  const t1 = trace[trace.length - 1]!;
  if (Math.hypot(t0[0] - s0[0], t0[1] - s0[1]) > 0.2 || Math.hypot(t1[0] - s1[0], t1[1] - s1[1]) > 0.2) return null;
  if (trace.some((q) => distToPath(q, stroke) > 0.16)) return null;
  const pts = sample(stroke, 10);
  let sum = 0;
  for (const q of pts) {
    const d = trace.reduce((m, r) => Math.min(m, Math.hypot(r[0] - q[0], r[1] - q[1])), Infinity);
    if (d > 0.16) return null;
    sum += d;
  }
  return sum / pts.length;
}

const H = 300;

function mount(host: HTMLElement, p: StrokeTraceSpec, ctx: ActivityContext): Mounted {
  const strokes = GLYPHS[p.glyph]!;
  const cap = p.caption ?? '按笔顺描一描';
  return mountScene(host, H, cap, ctx, (api) => {
    const session = create(p);
    const inkT = new Array<number>(strokes.length).fill(-1);
    let trace: Pt[] = [];
    let tracing = false;
    let fade = 0;
    let said = '';
    let saidT = 0;
    const box = (w: number) => {
      const s = Math.min(w - 40, 224);
      return { x: (w - s) / 2, y: 52, s };
    };
    const px = (w: number, q: Pt): [number, number] => {
      const b = box(w);
      return [b.x + q[0] * b.s, b.y + q[1] * b.s];
    };
    const pathTo = (c: CanvasRenderingContext2D, w: number, pts: Pt[], upTo = 1): void => {
      const s = sample(pts, 24).slice(0, Math.max(2, Math.round(24 * upTo)));
      c.beginPath();
      s.forEach((q, i) => {
        const [x, y] = px(w, q);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
    };
    return {
      draw(c, w, _h, dt, t) {
        drawCaption(c, cap, w, INK);
        const b = box(w);
        // The practice grid.
        c.fillStyle = 'rgba(253,250,243,0.9)';
        c.fillRect(b.x, b.y, b.s, b.s);
        c.save();
        c.setLineDash([5, 5]);
        c.strokeStyle = 'rgba(229,107,88,0.35)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(b.x, b.y + b.s / 2);
        c.lineTo(b.x + b.s, b.y + b.s / 2);
        c.moveTo(b.x + b.s / 2, b.y);
        c.lineTo(b.x + b.s / 2, b.y + b.s);
        c.moveTo(b.x, b.y);
        c.lineTo(b.x + b.s, b.y + b.s);
        c.moveTo(b.x + b.s, b.y);
        c.lineTo(b.x, b.y + b.s);
        c.stroke();
        c.restore();
        c.strokeStyle = PALETTE.redDark;
        c.lineWidth = 2;
        c.strokeRect(b.x, b.y, b.s, b.s);
        c.lineCap = 'round';
        c.lineJoin = 'round';
        const st = session.state;
        const wd = b.s * 0.07;
        // Ghosts of the strokes still to write, then the ink.
        strokes.forEach((s, i) => {
          if (st.inked[i]) return;
          pathTo(c, w, s.pts);
          c.strokeStyle = 'rgba(58,47,42,0.14)';
          c.lineWidth = wd;
          c.stroke();
        });
        strokes.forEach((s, i) => {
          if (!st.inked[i]) return;
          if (inkT[i]! < 0) inkT[i] = 0;
          inkT[i] = inkT[i]! + dt;
          const k = easeOutCubic(inkT[i]! / 0.45);
          pathTo(c, w, s.pts, k);
          c.strokeStyle = session.done ? PALETTE.leafDark : INK;
          c.lineWidth = wd * (session.done ? 1 + 0.08 * Math.sin(t * 6) : 1);
          c.stroke();
          if (k < 1) {
            const e = sample(s.pts, 24)[Math.min(23, Math.round(23 * k))]!;
            const [x, y] = px(w, e);
            inkCircle(c, x, y, wd * 0.7, { fill: INK, width: 1, seed: i });
          }
        });
        if (!session.done) {
          const cur = strokes[st.next]!;
          // The stroke to write: a bright guide with a dot running along it from the start.
          pathTo(c, w, cur.pts);
          c.save();
          c.setLineDash([8, 7]);
          c.strokeStyle = PALETTE.red;
          c.lineWidth = 2.4;
          c.stroke();
          c.restore();
          const f = (t * 0.6) % 1;
          const [dx, dy] = px(w, sample(cur.pts, 40)[Math.min(39, Math.floor(f * 40))]!);
          inkCircle(c, dx, dy, 7, { fill: PALETTE.yellow, width: 2, seed: 6 });
          // The numbers of the strokes to come (the next one at its start).
          for (let i = st.next; i < strokes.length; i++) {
            const [nx, ny] = px(w, strokes[i]!.pts[0]!);
            inkCircle(c, nx - 9, ny - 9, 8, { fill: i === st.next ? PALETTE.red : PALETTE.white, width: 1.5, seed: i + 30 });
            inkText(c, String(i + 1), nx - 9, ny - 8, { size: 10, color: i === st.next ? PALETTE.white : INK });
          }
        }
        // What the player is drawing.
        fade = Math.max(0, fade - dt * 2);
        if (trace.length > 1 && (tracing || fade > 0)) {
          c.globalAlpha = tracing ? 1 : fade;
          c.beginPath();
          trace.forEach((q, i) => {
            const [x, y] = px(w, q);
            if (i === 0) c.moveTo(x, y);
            else c.lineTo(x, y);
          });
          c.strokeStyle = PALETTE.glass;
          c.lineWidth = wd * 0.6;
          c.stroke();
          c.globalAlpha = 1;
        }
        saidT = Math.max(0, saidT - dt);
        const line = session.done ? L(`写好了：${p.glyph.length === 1 ? p.glyph : ''}`, `Well written: ${p.glyph.length === 1 ? p.glyph : ''}`) : saidT > 0 ? said : L(`第 ${st.next + 1} 笔：${strokes[st.next]!.name}`, `Stroke ${st.next + 1}: ${T(strokes[st.next]!.name)}`);
        fitText(c, line, w / 2, b.y + b.s + 22, w - 16, { size: 16, color: session.done ? PALETTE.leafDark : INK });
      },
      pointer: {
        down(x, y) {
          if (session.done) return false;
          const b = box(api.stage.w);
          if (x < b.x - 12 || x > b.x + b.s + 12 || y < b.y - 12 || y > b.y + b.s + 12) return false;
          tracing = true;
          trace = [[(x - b.x) / b.s, (y - b.y) / b.s]];
          return true;
        },
        move(x, y, dragging) {
          if (!dragging || !tracing) return;
          const b = box(api.stage.w);
          trace.push([(x - b.x) / b.s, (y - b.y) / b.s]);
        },
        up() {
          if (!tracing) return;
          tracing = false;
          fade = 1;
          // The unwritten stroke that this trace follows best.
          let best = -1;
          let bs = Infinity;
          strokes.forEach((s, i) => {
            if (session.state.inked[i]) return;
            const sc = matchScore(trace, s.pts);
            if (sc !== null && sc < bs) {
              bs = sc;
              best = i;
            }
          });
          if (best < 0) {
            said = '再描一次：从圆点出发，沿虚线走';
            saidT = 1.6;
            return;
          }
          const r = session.act({ type: 'stroke', stroke: best });
          if (r === 'miss') {
            said = L(`先写第 ${session.state.next + 1} 笔：${strokes[session.state.next]!.name}`, `Write stroke ${session.state.next + 1} first: ${T(strokes[session.state.next]!.name)}`);
            saidT = 1.8;
            api.miss();
          } else if (r === 'ok' && session.done) {
            const b = box(api.stage.w);
            api.win(b.x + b.s / 2, b.y + b.s / 2);
          }
        },
      },
    };
  });
}

export const strokeTrace: MountableKind<StrokeTraceSpec, StrokeTraceAction, StrokeTraceState> = { id: 'stroke-trace', validate, create, solve, mount };
