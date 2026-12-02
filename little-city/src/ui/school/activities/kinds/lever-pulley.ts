// lever-pulley (minest): simple machines. Lever: slide the fulcrum along a plank so a small push lifts a heavy load
// up to a line (strong enough, and the push long enough). Pulley: hang movable wheels on the load so each strand of
// rope shares the weight (strong enough, and the rope long enough for the strands). Then push or pull and watch.

import { isNum, type ActResult, type Session } from '@/school/activity';
import { clamp, easeInOut, GOOD, BAD, inkCircle, inkLine, inkRect, inkText, INK, PALETTE } from '../ink';
import { mountScene } from '../scene';
import type { ActivityContext, MountableKind, Mounted } from '../types';
import { inBox, inkButton, Spring, type Box } from '../widgets';
import { L } from '@/school/i18n-en';

export interface LeverPulleySpec {
  kind: 'lever-pulley';
  mode: 'lever' | 'pulley';
  /** The load and the player's effort, in kilograms. */
  load: number;
  effort: number;
  /** How high the load must go, in cm (lever) or m (pulley). */
  rise: number;
  /** Lever: the plank has len equal slots, the fulcrum goes on slot 1 to len - 1; the push moves the effort end down by travel. */
  len?: number;
  travel?: number;
  /** Pulley: the rope the player can pull in, and the wheels in the tray. */
  reach?: number;
  wheels?: number;
  /** The fulcrum slot, or the wheels hung, at the start. */
  start: number;
  caption?: string;
}

export type LeverPulleyAction = { type: 'set'; n: number } | { type: 'go' };
export interface LeverPulleyState {
  n: number;
  tries: number;
}

export interface Outcome {
  strong: boolean;
  /** How far the load gets towards the line, 0 to 1 or more (1 or more is enough). */
  reach: number;
}

export function outcomeOf(p: LeverPulleySpec, n: number): Outcome {
  if (p.mode === 'lever') {
    const len = p.len ?? 0;
    const strong = p.effort * (len - n) >= p.load * n;
    return { strong, reach: (n * (p.travel ?? 0)) / (p.rise * (len - n)) };
  }
  const strands = n === 0 ? 1 : 2 * n;
  return { strong: p.effort * strands >= p.load, reach: (p.reach ?? 0) / (strands * p.rise) };
}

const works = (p: LeverPulleySpec, n: number): boolean => {
  const o = outcomeOf(p, n);
  return o.strong && o.reach >= 1;
};

const range = (p: LeverPulleySpec): [number, number] => (p.mode === 'lever' ? [1, (p.len ?? 2) - 1] : [0, p.wheels ?? 0]);

function validate(p: LeverPulleySpec): string | null {
  if (p.mode !== 'lever' && p.mode !== 'pulley') return 'mode must be lever or pulley';
  if (!isNum(p.load, 1, 999) || !isNum(p.effort, 1, 999) || !isNum(p.rise, 1, 999)) return 'load, effort and rise must be numbers';
  if (p.mode === 'lever' && (!isNum(p.len, 4, 12) || !Number.isInteger(p.len) || !isNum(p.travel, 1, 999))) return 'a lever needs len 4 to 12 and travel';
  if (p.mode === 'pulley' && (!isNum(p.wheels, 1, 4) || !Number.isInteger(p.wheels) || !isNum(p.reach, 1, 999))) return 'a pulley needs 1 to 4 wheels and reach';
  const [lo, hi] = range(p);
  if (!isNum(p.start, lo, hi) || !Number.isInteger(p.start)) return 'start is out of range';
  if (works(p, p.start)) return 'it already works at the start';
  return solve(p).length ? null : 'no setting works';
}

function create(p: LeverPulleySpec): Session<LeverPulleyAction, LeverPulleyState> {
  const state: LeverPulleyState = { n: p.start, tries: 0 };
  let done = false;
  return {
    state,
    get done() {
      return done;
    },
    act(a): ActResult {
      const [lo, hi] = range(p);
      if (a.type === 'set') {
        if (!Number.isInteger(a.n) || a.n < lo || a.n > hi) return 'ignored';
        state.n = a.n;
        return 'ok';
      }
      if (a.type !== 'go') return 'ignored';
      state.tries++;
      if (works(p, state.n)) {
        done = true;
        return 'ok';
      }
      return 'miss';
    },
  };
}

function solve(p: LeverPulleySpec): LeverPulleyAction[] {
  const [lo, hi] = range(p);
  for (let n = lo; n <= hi; n++) if (works(p, n)) return [{ type: 'set', n }, { type: 'go' }];
  return [];
}

// ---------- drawing

const H = 292;

function mount(host: HTMLElement, p: LeverPulleySpec, ctx: ActivityContext): Mounted {
  const lever = p.mode === 'lever';
  return mountScene(host, H, p.caption ?? (lever ? '杠杆' : '滑轮组'), ctx, (api) => {
    const session = create(p);
    const pos = new Spring(p.start);
    let anim: { k: number; frac: number; strong: boolean; wait: number } | null = null;
    let msg = '';
    let msgT = 0;
    let shake = 0;
    let drag: { x: number; y: number; sx: number; sy: number; moved: boolean; from: 'fulcrum' | 'wheel' | 'tray' } | null = null;
    let hoverGo = false;
    const goBox = (w: number): Box => ({ x: w - 96, y: H - 48, w: 82, h: 36 });
    const ground = 232;
    const px = (w: number): { l: number; len: number; u: number } => {
      const len = Math.min(w - 150, 440);
      return { l: (w - len) / 2 - 20, len, u: len / (p.len ?? 1) };
    };
    const risePx = (): number => clamp(p.rise * (lever ? 3 : 24), 30, 96);

    const fulcrumX = (w: number, n: number): number => px(w).l + n * px(w).u;
    const slotAtX = (w: number, x: number): number => clamp(Math.round((x - px(w).l) / px(w).u), 1, (p.len ?? 2) - 1);

    const say = (m: string): void => {
      msg = m;
      msgT = 2.4;
    };
    const go = (): void => {
      if (anim) return;
      const o = outcomeOf(p, session.state.n);
      const r = session.act({ type: 'go' });
      anim = { k: 0, frac: o.strong ? Math.min(1, o.reach) : 0, strong: o.strong, wait: 0 };
      if (r === 'miss') {
        api.miss();
        say(!o.strong ? (lever ? '力气不够，抬不动' : '拉不动，太重了') : lever ? '推到底了，重物没到线' : '绳子不够长，没拉到线');
      }
    };

    return {
      draw(c, w, _h, dt, t) {
        const st = session.state;
        const n = pos.step(st.n, dt, 160, 14);
        shake = Math.max(0, shake - dt * 3);
        let lift = 0;
        if (anim) {
          anim.k = Math.min(1, anim.k + dt / (api.ctx.reduceMotion ? 0.1 : 1.3));
          lift = easeInOut(anim.k) * anim.frac;
          if (anim.k >= 1) {
            if (session.done) {
              api.win(w / 2, 110);
              anim = null;
            } else {
              anim.wait += dt;
              if (anim.wait > 0.9) {
                anim = null;
                lift = 0;
              } else lift = anim.frac;
            }
          }
          if (anim && !anim.strong) shake = 0.6;
        }
        const target = risePx();
        // Ground.
        c.fillStyle = 'rgba(58,47,42,0.12)';
        c.fillRect(0, ground, w, 3);
        const bounceX = Math.sin(t * 50) * 3 * shake;
        if (lever) {
          const g = px(w);
          const fx = g.l + n * g.u;
          const fy = ground - 32;
          const aL = n * g.u;
          // The plank rises on the load side by lift * target.
          const up = lift * target;
          const th = Math.asin(clamp(up / aL, 0, 0.9));
          // When the player's setting is not strong enough, the plank only tips towards the load side a little.
          const idle = anim ? 0 : clamp((outcomeOf(p, st.n).strong ? 0.07 : -0.06), -0.1, 0.1);
          const ang = th + idle;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const lx = fx - aL * ca;
          const ly = fy - aL * sa;
          const rx = fx + (g.len - aL) * ca;
          const ry = fy + (g.len - aL) * sa;
          // Fulcrum.
          c.fillStyle = PALETTE.white;
          c.beginPath();
          c.moveTo(fx, fy);
          c.lineTo(fx - 22, ground);
          c.lineTo(fx + 22, ground);
          c.closePath();
          c.fill();
          c.strokeStyle = INK;
          c.lineWidth = 2.4;
          c.lineJoin = 'round';
          c.stroke();
          if (!anim) {
            inkText(c, '↔', fx, ground - 12, { size: 14, color: PALETTE.red });
          }
          // Slot ticks.
          for (let i = 0; i <= (p.len ?? 0); i++) {
            c.strokeStyle = 'rgba(58,47,42,0.4)';
            c.lineWidth = 1.2;
            c.beginPath();
            c.moveTo(g.l + i * g.u, ground + 6);
            c.lineTo(g.l + i * g.u, ground + 12);
            c.stroke();
          }
          // Plank.
          c.save();
          c.lineCap = 'round';
          inkLine(c, lx, ly, rx, ry, { seed: 3, width: 9, color: '#c79a64', wobble: 0.6 });
          inkLine(c, lx, ly, rx, ry, { seed: 4, width: 2.2, wobble: 0.6 });
          c.restore();
          // The load, a crate on the load end.
          const cs = 26 + Math.min(12, Math.sqrt(p.load));
          inkRect(c, lx - cs / 2 + bounceX, ly - cs - 5, cs, cs, { fill: PALETTE.glass, width: 2.2, seed: 8 });
          inkText(c, `${p.load}kg`, lx + bounceX, ly - cs / 2 - 5, { size: 12 });
          // The target line of the load.
          c.save();
          c.setLineDash([6, 5]);
          c.strokeStyle = GOOD;
          c.lineWidth = 2;
          const baseLoadY = fy;
          c.beginPath();
          c.moveTo(g.l - 30, baseLoadY - target - 5);
          c.lineTo(g.l + 26, baseLoadY - target - 5);
          c.stroke();
          c.restore();
          inkText(c, L(`升高 ${p.rise}cm`, `Rise ${p.rise} cm`), g.l - 6, baseLoadY - target - 16, { size: 11, color: GOOD });
          // The effort: a person-ish block with an arrow.
          const es = 22 + Math.min(10, Math.sqrt(p.effort));
          inkCircle(c, rx, ry - es - 10, 8, { seed: 11, fill: PALETTE.pink, width: 2 });
          inkRect(c, rx - es / 2, ry - es - 2, es, es, { fill: PALETTE.pink, width: 2.2, seed: 12 });
          inkText(c, `${p.effort}kg`, rx, ry - es / 2 - 2, { size: 11 });
          inkText(c, L(`向下推 ${p.travel}cm`, `Push down ${p.travel} cm`), rx, ground + 22, { size: 11, color: 'rgba(58,47,42,0.7)' });
          // Arm lengths.
          inkText(c, L(`左 ${n} 格`, `Left ${n}`), (lx + fx) / 2, ground + 22, { size: 11 });
          inkText(c, L(`右 ${(p.len ?? 0) - Math.round(n)} 格`, `Right ${(p.len ?? 0) - Math.round(n)}`), (fx + rx) / 2 + 20, ground + 36, { size: 11 });
        } else {
          const cx = w / 2 - 34;
          const topY = 36;
          const wheels = Math.round(n);
          const strands = wheels === 0 ? 1 : 2 * wheels;
          // The load goes up with `lift`; the block hangs under the moving wheels.
          const blockY0 = ground - 56;
          const blockY = blockY0 - lift * target;
          // Ceiling and fixed wheel.
          inkLine(c, cx - 70, topY - 10, cx + 70, topY - 10, { seed: 2, width: 6, color: '#8a7a68' });
          inkCircle(c, cx + 36, topY + 12, 12, { seed: 5, fill: PALETTE.white, width: 2.2 });
          inkLine(c, cx + 36, topY - 8, cx + 36, topY + 12, { seed: 6, width: 2 });
          // Rope strands from the ceiling to the moving block.
          for (let i = 0; i < strands; i++) {
            const x = strands === 1 ? cx : cx - 28 + (i * 56) / (strands - 1);
            c.strokeStyle = '#a07a45';
            c.lineWidth = 2.2;
            c.beginPath();
            c.moveTo(x, topY);
            c.lineTo(x, blockY - 8);
            c.stroke();
          }
          // Free end of the rope: goes over the fixed wheel and down to the hand.
          const pulled = lift * target * strands * 0.6;
          c.strokeStyle = '#a07a45';
          c.lineWidth = 2.2;
          c.beginPath();
          c.moveTo(cx, topY);
          c.quadraticCurveTo(cx + 18, topY - 14, cx + 36, topY - 0);
          c.lineTo(cx + 48, topY + 12);
          c.lineTo(cx + 48, ground - 70 + pulled);
          c.stroke();
          // Moving wheels.
          for (let i = 0; i < wheels; i++) {
            inkCircle(c, cx - 22 + (wheels === 1 ? 22 : (i * 44) / (wheels - 1)), blockY - 16, 9, { seed: 20 + i, fill: PALETTE.yellow, width: 2 });
          }
          inkRect(c, cx - 36, blockY - 8, 72, 10, { fill: '#8a7a68', width: 2, seed: 30 });
          const cs = 34 + Math.min(14, Math.sqrt(p.load));
          inkRect(c, cx - cs / 2 + bounceX, blockY + 2, cs, cs, { fill: PALETTE.glass, width: 2.2, seed: 31 });
          inkText(c, `${p.load}kg`, cx + bounceX, blockY + 2 + cs / 2, { size: 13 });
          // The puller.
          const hy = ground - 70 + pulled;
          inkCircle(c, cx + 48, hy, 9, { seed: 40, fill: PALETTE.pink, width: 2 });
          inkText(c, L(`拉力 ${p.effort}kg`, `Pull ${p.effort} kg`), cx + 94, hy, { size: 12 });
          // The goal line.
          c.save();
          c.setLineDash([6, 5]);
          c.strokeStyle = GOOD;
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(cx - 70, blockY0 - target + 2);
          c.lineTo(cx + 70, blockY0 - target + 2);
          c.stroke();
          c.restore();
          inkText(c, L(`升高 ${p.rise}m`, `Rise ${p.rise} m`), cx - 100, blockY0 - target + 2, { size: 11, color: GOOD });
          inkText(c, L(`绳子最多拉 ${p.reach}m`, `Rope pulls ${p.reach} m at most`), cx + 94, topY + 14, { size: 11, align: 'center', color: 'rgba(58,47,42,0.75)' });
          inkText(c, L(`承重的绳子 ${strands} 股`, `${strands} supporting ${strands === 1 ? 'strand' : 'strands'}`), cx - 100, topY + 14, { size: 11, color: INK });
          // Wheel tray.
          const avail = (p.wheels ?? 0) - wheels;
          for (let i = 0; i < avail; i++) {
            const tx = w / 2 - 30 + i * 30 - ((p.wheels ?? 0) * 30) / 2;
            const hot = drag?.from === 'tray' && i === 0 && drag.moved;
            if (!hot) inkCircle(c, tx + 30, H - 30 + Math.sin(t * 3 + i) * 1.2, 10, { seed: 50 + i, fill: PALETTE.yellow, width: 2 });
          }
          inkText(c, '滑轮：拖到重物上，点一下取下', w / 2 - 70, H - 8, { size: 11, color: 'rgba(58,47,42,0.7)' });
        }
        if (drag?.moved) inkCircle(c, drag.x, drag.y, 11, { seed: 60, fill: PALETTE.yellow, width: 2.2 });
        inkButton(c, goBox(w), lever ? '推' : '拉', { hot: hoverGo, off: anim !== null, fill: PALETTE.leaf });
        msgT -= dt;
        if (msgT > 0) inkText(c, msg, w / 2, 16, { size: 14, color: BAD });
        else if (!anim && !session.done) inkText(c, lever ? '拖动三角支点，再推' : '拖滑轮挂到重物上，再拉', w / 2, 16, { size: 12, color: 'rgba(58,47,42,0.7)' });
      },
      pointer: {
        down(x, y) {
          const w = api.stage.w;
          if (inBox(goBox(w), x, y)) {
            go();
            return false;
          }
          if (anim) return false;
          if (lever) {
            const fx = fulcrumX(w, session.state.n);
            if (Math.abs(x - fx) < 34 && y > ground - 50) {
              drag = { x, y, sx: x, sy: y, moved: false, from: 'fulcrum' };
              return true;
            }
            return false;
          }
          const wheels = session.state.n;
          const avail = (p.wheels ?? 0) - wheels;
          if (avail > 0 && y > H - 52 && Math.abs(x - w / 2 + 40) < 120) {
            drag = { x, y, sx: x, sy: y, moved: false, from: 'tray' };
            return true;
          }
          if (wheels > 0 && Math.abs(x - (w / 2 - 34)) < 60 && y > ground - 100 && y < ground) {
            drag = { x, y, sx: x, sy: y, moved: false, from: 'wheel' };
            return true;
          }
          return false;
        },
        move(x, y, dragging) {
          if (drag && dragging) {
            drag.x = x;
            drag.y = y;
            if (Math.hypot(x - drag.sx, y - drag.sy) > 7) drag.moved = true;
            if (drag.from === 'fulcrum') session.act({ type: 'set', n: slotAtX(api.stage.w, x) });
          } else hoverGo = inBox(goBox(api.stage.w), x, y);
        },
        up(x, y) {
          const d = drag;
          drag = null;
          if (!d || d.from === 'fulcrum') return;
          const n = session.state.n;
          if (d.from === 'tray') {
            if (!d.moved || y < ground - 20) session.act({ type: 'set', n: n + 1 });
          } else if (!d.moved || y > ground - 10 || x < 20) session.act({ type: 'set', n: n - 1 });
        },
      },
    };
  });
}

export const leverPulley: MountableKind<LeverPulleySpec, LeverPulleyAction, LeverPulleyState> = { id: 'lever-pulley', validate, create, solve, mount };
