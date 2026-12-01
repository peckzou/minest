// block-code (minest): snap arrow blocks (forward, turn left, turn right, repeat) into a short program, press run and
// watch the robot walk it through a maze. It must stop on the flag with every star collected.

import { isNum, type ActResult, type Session } from '@/school/activity';
import { clamp, easeInOut, GOOD, BAD, inkCircle, inkLine, inkRect, inkText, INK, PALETTE } from '../ink';
import { mountScene } from '../scene';
import type { ActivityContext, MountableKind, Mounted } from '../types';
import { inBox, inkButton, type Box } from '../widgets';

export type Block = 'F' | 'L' | 'R' | 'LOOP';

export interface BlockCodeSpec {
  kind: 'block-code';
  /** Rows of the maze: '#' wall, '.' floor, 'S' start, 'G' flag, '*' star. */
  grid: string[];
  /** The way the robot faces at the start: 0 up, 1 right, 2 down, 3 left. */
  dir: 0 | 1 | 2 | 3;
  /** The blocks the player may use. */
  blocks: Block[];
  /** How many times a repeat block repeats the block after it. */
  loopN: number;
  /** The most blocks in the program. */
  max: number;
  caption?: string;
}

export type BlockCodeAction = { type: 'add'; block: Block; at?: number } | { type: 'remove'; index: number } | { type: 'clear' } | { type: 'run' };

export interface Step {
  x: number;
  y: number;
  d: number;
  /** The program block being run. */
  at: number;
  bump: boolean;
}
export interface Run {
  steps: Step[];
  ok: boolean;
  stars: number;
  bumped: boolean;
  atGoal: boolean;
}
export interface BlockCodeState {
  prog: Block[];
  runs: number;
  last: Run | null;
}

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

interface Cmd {
  c: 'F' | 'L' | 'R';
  at: number;
}

function expand(prog: readonly Block[], loopN: number): Cmd[] {
  const parse = (i: number): [Cmd[], number] => {
    const b = prog[i];
    if (b === undefined) return [[], i];
    if (b === 'LOOP') {
      const [sub, next] = parse(i + 1);
      const out: Cmd[] = [];
      for (let k = 0; k < loopN && out.length < 300; k++) out.push(...sub);
      return [out, next];
    }
    return [[{ c: b, at: i }], i + 1];
  };
  const all: Cmd[] = [];
  let i = 0;
  while (i < prog.length) {
    const [cmds, next] = parse(i);
    all.push(...cmds);
    i = Math.max(next, i + 1);
  }
  return all.slice(0, 300);
}

export function cellAt(p: BlockCodeSpec, x: number, y: number): string {
  return p.grid[y]?.[x] ?? '#';
}

function findStart(p: BlockCodeSpec): [number, number] {
  for (const [y, row] of p.grid.entries()) {
    const x = row.indexOf('S');
    if (x >= 0) return [x, y];
  }
  return [0, 0];
}

export function starCount(p: BlockCodeSpec): number {
  return p.grid.join('').split('*').length - 1;
}

export function simulate(p: BlockCodeSpec, prog: readonly Block[]): Run {
  let [x, y] = findStart(p);
  let d = p.dir;
  const got = new Set<string>();
  const steps: Step[] = [{ x, y, d, at: -1, bump: false }];
  let bumped = false;
  for (const cmd of expand(prog, p.loopN)) {
    if (cmd.c === 'L') d = (d + 3) % 4;
    else if (cmd.c === 'R') d = (d + 1) % 4;
    else {
      const nx = x + DX[d]!;
      const ny = y + DY[d]!;
      if (cellAt(p, nx, ny) === '#') {
        steps.push({ x, y, d, at: cmd.at, bump: true });
        bumped = true;
        break;
      }
      x = nx;
      y = ny;
      if (cellAt(p, x, y) === '*') got.add(`${x},${y}`);
    }
    steps.push({ x, y, d, at: cmd.at, bump: false });
  }
  const atGoal = cellAt(p, x, y) === 'G';
  return { steps, ok: !bumped && atGoal && got.size === starCount(p), stars: got.size, bumped, atGoal };
}

function validate(p: BlockCodeSpec): string | null {
  if (!Array.isArray(p.grid) || p.grid.length < 3 || p.grid.length > 5) return 'grid must have 3 to 5 rows';
  const cols = p.grid[0]?.length ?? 0;
  if (cols < 3 || cols > 9 || p.grid.some((r) => typeof r !== 'string' || r.length !== cols || /[^#.SG*]/.test(r))) return 'grid rows must be equal, 3 to 9 wide, of # . S G *';
  const all = p.grid.join('');
  if (all.split('S').length !== 2 || all.split('G').length !== 2) return 'the maze needs one S and one G';
  if (![0, 1, 2, 3].includes(p.dir)) return 'dir must be 0 to 3';
  if (!Array.isArray(p.blocks) || p.blocks.length < 2 || !p.blocks.every((b) => ['F', 'L', 'R', 'LOOP'].includes(b))) return 'blocks must be F, L, R or LOOP';
  if (!isNum(p.loopN, 2, 9) || !Number.isInteger(p.loopN)) return 'loopN must be 2 to 9';
  if (!isNum(p.max, 2, 8) || !Number.isInteger(p.max)) return 'max must be 2 to 8';
  return solve(p).length ? null : 'the maze cannot be solved with these blocks';
}

function create(p: BlockCodeSpec): Session<BlockCodeAction, BlockCodeState> {
  const state: BlockCodeState = { prog: [], runs: 0, last: null };
  let done = false;
  return {
    state,
    get done() {
      return done;
    },
    act(a): ActResult {
      if (a.type === 'add') {
        if (!p.blocks.includes(a.block) || state.prog.length >= p.max) return 'ignored';
        const at = clamp(a.at ?? state.prog.length, 0, state.prog.length);
        state.prog.splice(at, 0, a.block);
        return 'ok';
      }
      if (a.type === 'remove') {
        if (a.index < 0 || a.index >= state.prog.length) return 'ignored';
        state.prog.splice(a.index, 1);
        return 'ok';
      }
      if (a.type === 'clear') {
        state.prog.length = 0;
        return 'ok';
      }
      if (a.type === 'run') {
        if (!state.prog.length) return 'ignored';
        state.runs++;
        state.last = simulate(p, state.prog);
        if (state.last.ok) {
          done = true;
          return 'ok';
        }
        return 'miss';
      }
      return 'ignored';
    },
  };
}

function solve(p: BlockCodeSpec): BlockCodeAction[] {
  const prog: Block[] = [];
  const dfs = (len: number): boolean => {
    if (prog.length === len) return simulate(p, prog).ok;
    for (const b of p.blocks) {
      prog.push(b);
      if (dfs(len)) return true;
      prog.pop();
    }
    return false;
  };
  for (let len = 1; len <= p.max; len++) {
    if (dfs(len)) return [...prog.map((block): BlockCodeAction => ({ type: 'add', block })), { type: 'run' }];
  }
  return [];
}

// ---------- drawing

const CS = 34;
const BLOCK_COLOR: Record<Block, string> = { F: PALETTE.leaf, L: PALETTE.glass, R: PALETTE.glass, LOOP: PALETTE.magic };

function drawBlock(c: CanvasRenderingContext2D, b: Block, x: number, y: number, w: number, h: number, loopN: number, lit: boolean, seed: number): void {
  inkRect(c, x, y, w, h, { fill: lit ? PALETTE.yellow : BLOCK_COLOR[b], width: 2, seed });
  const cx = x + w / 2;
  const cy = y + h / 2;
  c.strokeStyle = INK;
  c.fillStyle = INK;
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const s = Math.min(w, h) * 0.28;
  c.beginPath();
  if (b === 'F') {
    c.moveTo(cx, cy + s);
    c.lineTo(cx, cy - s);
    c.moveTo(cx - s * 0.7, cy - s * 0.3);
    c.lineTo(cx, cy - s);
    c.lineTo(cx + s * 0.7, cy - s * 0.3);
    c.stroke();
  } else if (b === 'L' || b === 'R') {
    const m = b === 'L' ? -1 : 1;
    c.moveTo(cx - m * s * 0.7, cy + s);
    c.lineTo(cx - m * s * 0.7, cy - s * 0.2);
    c.quadraticCurveTo(cx - m * s * 0.7, cy - s, cx + m * s * 0.1, cy - s);
    c.lineTo(cx + m * s * 0.9, cy - s);
    c.moveTo(cx + m * s * 0.3, cy - s * 1.6);
    c.lineTo(cx + m * s * 0.95, cy - s);
    c.lineTo(cx + m * s * 0.3, cy - s * 0.4);
    c.stroke();
  } else {
    c.arc(cx - s * 0.2, cy - 2, s * 0.8, Math.PI * 0.2, Math.PI * 1.7);
    c.stroke();
    c.beginPath();
    c.moveTo(cx + s * 0.4, cy - s * 1.1);
    c.lineTo(cx + s * 0.75, cy - s * 0.55);
    c.lineTo(cx + s * 0.05, cy - s * 0.5);
    c.closePath();
    c.fill();
    inkText(c, `×${loopN}`, cx, y + h - 7, { size: 11 });
  }
}

function drawRobot(c: CanvasRenderingContext2D, x: number, y: number, d: number, t: number, o: { shake?: number; joy?: boolean }): void {
  const bob = Math.sin(t * 6) * 1.2;
  c.save();
  c.translate(x + (o.shake ?? 0), y + bob);
  inkRect(c, -11, -10, 22, 20, { fill: PALETTE.white, width: 2, seed: 4 });
  inkLine(c, 0, -10, 0, -16, { seed: 5, width: 2 });
  inkCircle(c, 0, -17, 2.4, { seed: 6, fill: PALETTE.red, width: 1.4 });
  const ex = DX[d]! * 3;
  const ey = DY[d]! * 2.5;
  inkCircle(c, -5 + ex, -3 + ey, 2.8, { seed: 7, fill: INK, width: 1 });
  inkCircle(c, 5 + ex, -3 + ey, 2.8, { seed: 8, fill: INK, width: 1 });
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  if (o.joy) c.arc(0, 3, 4, 0.1, Math.PI - 0.1);
  else {
    c.moveTo(-4, 5);
    c.lineTo(4, 5);
  }
  c.stroke();
  // A small pointer shows where it faces.
  c.fillStyle = PALETTE.yellow;
  c.beginPath();
  c.moveTo(DX[d]! * 17, DY[d]! * 17);
  c.lineTo(DX[d]! * 11 - DY[d]! * 4, DY[d]! * 11 + DX[d]! * 4);
  c.lineTo(DX[d]! * 11 + DY[d]! * 4, DY[d]! * 11 - DX[d]! * 4);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

function mount(host: HTMLElement, p: BlockCodeSpec, ctx: ActivityContext): Mounted {
  const rows = p.grid.length;
  const cols = p.grid[0]!.length;
  const gridH = rows * CS;
  const progY = 14 + gridH + 14;
  const trayY = progY + 50;
  const H = trayY + 46;
  return mountScene(host, H, p.caption ?? '积木编程', ctx, (api) => {
    const session = create(p);
    const start = findStart(p);
    const robot = { x: start[0], y: start[1], d: p.dir as number };
    const taken = new Set<string>();
    let anim: { run: Run; i: number; k: number; wait: number } | null = null;
    let msg = '';
    let msgT = 0;
    let drag: { block: Block; from: number; x: number; y: number; sx: number; sy: number; moved: boolean } | null = null;
    let hot = '';
    let shake = 0;
    const sw = (w: number): number => Math.min(44, (w - 24) / p.max);
    const slotBox = (w: number, i: number): Box => ({ x: (w - sw(w) * p.max) / 2 + i * sw(w), y: progY, w: sw(w) - 4, h: 38 });
    const trayBox = (w: number, i: number): Box => {
      const total = p.blocks.length * 52;
      return { x: 12 + i * 52 + Math.max(0, (w - 24 - total - 140) / 2), y: trayY, w: 46, h: 40 };
    };
    const runBox = (w: number): Box => ({ x: w - 12 - 62, y: trayY + 2, w: 62, h: 36 });
    const clearBox = (w: number): Box => ({ x: w - 12 - 62 - 56, y: trayY + 2, w: 50, h: 36 });
    const gx = (w: number): number => (w - cols * CS) / 2;
    const insertAt = (w: number, x: number): number => {
      const n = session.state.prog.length;
      for (let i = 0; i < n; i++) if (x < slotBox(w, i).x + slotBox(w, i).w / 2) return i;
      return n;
    };
    const reset = (): void => {
      robot.x = start[0];
      robot.y = start[1];
      robot.d = p.dir;
      taken.clear();
    };
    const say = (m: string): void => {
      msg = m;
      msgT = 2.2;
    };

    return {
      draw(c, w, _h, dt, t) {
        const g0 = gx(w);
        // The maze.
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const ch = cellAt(p, x, y);
            const px = g0 + x * CS;
            const py = 14 + y * CS;
            if (ch === '#') {
              inkRect(c, px + 1, py + 1, CS - 2, CS - 2, { fill: '#b9a68f', width: 1.6, seed: x * 7 + y });
              inkLine(c, px + 6, py + CS - 8, px + CS - 8, py + 8, { seed: x + y, width: 1, color: 'rgba(58,47,42,0.35)' });
            } else {
              c.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.4)';
              c.fillRect(px + 1, py + 1, CS - 2, CS - 2);
              c.strokeStyle = 'rgba(58,47,42,0.2)';
              c.lineWidth = 1;
              c.strokeRect(px + 1.5, py + 1.5, CS - 3, CS - 3);
            }
            const cx = px + CS / 2;
            const cy = py + CS / 2;
            if (ch === 'G') {
              inkLine(c, cx - 6, cy + 12, cx - 6, cy - 12, { seed: 3, width: 2.4 });
              const wv = api.ctx.reduceMotion ? 0 : Math.sin(t * 5) * 2.5;
              c.fillStyle = PALETTE.red;
              c.beginPath();
              c.moveTo(cx - 5, cy - 12);
              c.quadraticCurveTo(cx + 4, cy - 12 + wv, cx + 12, cy - 8);
              c.quadraticCurveTo(cx + 4, cy - 5 - wv, cx - 5, cy - 3);
              c.closePath();
              c.fill();
              c.strokeStyle = INK;
              c.lineWidth = 1.4;
              c.stroke();
            } else if (ch === '*' && !taken.has(`${x},${y}`)) {
              const s = 8 + Math.sin(t * 4 + x) * 1.2;
              c.fillStyle = PALETTE.yellow;
              c.beginPath();
              for (let k = 0; k < 10; k++) {
                const a = -Math.PI / 2 + (k * Math.PI) / 5;
                const r = k % 2 ? s * 0.45 : s;
                c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
              }
              c.closePath();
              c.fill();
              c.strokeStyle = INK;
              c.lineWidth = 1.6;
              c.stroke();
            }
          }
        }
        // The run.
        if (anim) {
          const steps = anim.run.steps;
          anim.k += dt / (api.ctx.reduceMotion ? 0.1 : 0.42);
          if (anim.wait > 0) {
            anim.wait -= dt;
            if (anim.wait <= 0) {
              anim = null;
              reset();
            }
          } else {
            while (anim.k >= 1 && anim.i < steps.length - 1) {
              anim.k -= 1;
              anim.i++;
              const s = steps[anim.i]!;
              if (!s.bump) {
                robot.x = s.x;
                robot.y = s.y;
                robot.d = s.d;
                if (cellAt(p, s.x, s.y) === '*') taken.add(`${s.x},${s.y}`);
              } else {
                shake = 1;
                api.miss();
              }
            }
            const cur = steps[anim.i]!;
            const nxt = steps[anim.i + 1];
            if (anim.i >= steps.length - 1) {
              if (anim.run.ok) {
                api.win(g0 + (robot.x + 0.5) * CS, 14 + (robot.y + 0.5) * CS);
                anim = null;
              } else {
                if (!anim.run.bumped) {
                  say(anim.run.atGoal ? '星星没收齐' : '没有停在旗子上');
                  api.miss();
                } else say('撞到墙了');
                anim.wait = 0.9;
              }
            } else if (nxt && !nxt.bump) {
              robot.x = cur.x + (nxt.x - cur.x) * easeInOut(anim.k);
              robot.y = cur.y + (nxt.y - cur.y) * easeInOut(anim.k);
              let dd = nxt.d - cur.d;
              if (dd > 2) dd -= 4;
              if (dd < -2) dd += 4;
              robot.d = dd === 0 || anim.k < 0.5 ? cur.d : nxt.d;
            }
          }
        }
        shake = Math.max(0, shake - dt * 4);
        const rx = g0 + (robot.x + 0.5) * CS;
        const ry = 14 + (robot.y + 0.5) * CS;
        drawRobot(c, rx, ry, robot.d, t, { shake: Math.sin(t * 60) * 3 * shake, joy: api.won });
        // The program.
        const prog = session.state.prog;
        const litAt = anim ? anim.run.steps[anim.i]?.at ?? -1 : -1;
        inkText(c, '程序', 10, progY - 6, { size: 11, align: 'left', color: 'rgba(58,47,42,0.6)' });
        for (let i = 0; i < p.max; i++) {
          const b = slotBox(w, i);
          if (i < prog.length && !(drag && drag.from === i && drag.moved)) drawBlock(c, prog[i]!, b.x, b.y, b.w, b.h, p.loopN, litAt === i, i * 5);
          else {
            c.save();
            c.setLineDash([4, 4]);
            c.strokeStyle = 'rgba(58,47,42,0.4)';
            c.lineWidth = 1.4;
            c.strokeRect(b.x, b.y, b.w, b.h);
            c.restore();
          }
        }
        // The tray.
        for (const [i, b] of p.blocks.entries()) {
          const bx = trayBox(w, i);
          drawBlock(c, b, bx.x, bx.y - (hot === `t${i}` ? 3 : 0), bx.w, bx.h, p.loopN, false, 50 + i);
        }
        const running = anim !== null;
        inkButton(c, clearBox(w), '清空', { hot: hot === 'clear', off: running || !prog.length, fill: PALETTE.white });
        inkButton(c, runBox(w), '运行', { hot: hot === 'run', off: running || !prog.length, fill: PALETTE.leaf });
        if (drag?.moved) drawBlock(c, drag.block, drag.x - 20, drag.y - 19, 40, 38, p.loopN, false, 99);
        msgT -= dt;
        if (msgT > 0) inkText(c, msg, w / 2, 14 + gridH / 2, { size: 15, color: BAD });
        if (api.won) inkText(c, '到达！', w / 2, 14 + gridH / 2, { size: 18, color: GOOD });
      },
      pointer: {
        down(x, y) {
          if (anim) return false;
          const w = api.stage.w;
          const prog = session.state.prog;
          if (inBox(runBox(w), x, y)) {
            if (prog.length) {
              const r = session.act({ type: 'run' });
              anim = { run: session.state.last!, i: 0, k: 0, wait: 0 };
              reset();
              if (r === 'ignored') anim = null;
            }
            return false;
          }
          if (inBox(clearBox(w), x, y)) {
            session.act({ type: 'clear' });
            return false;
          }
          for (const [i, b] of p.blocks.entries()) {
            if (inBox(trayBox(w, i), x, y)) {
              drag = { block: b, from: -1, x, y, sx: x, sy: y, moved: false };
              return true;
            }
          }
          for (let i = 0; i < prog.length; i++) {
            if (inBox(slotBox(w, i), x, y)) {
              drag = { block: prog[i]!, from: i, x, y, sx: x, sy: y, moved: false };
              return true;
            }
          }
          return false;
        },
        move(x, y, dragging) {
          const w = api.stage.w;
          if (drag && dragging) {
            drag.x = x;
            drag.y = y;
            if (Math.hypot(x - drag.sx, y - drag.sy) > 7) drag.moved = true;
            return;
          }
          hot = inBox(runBox(w), x, y) ? 'run' : inBox(clearBox(w), x, y) ? 'clear' : '';
          if (!hot) p.blocks.forEach((_, i) => {
            if (inBox(trayBox(w, i), x, y)) hot = `t${i}`;
          });
        },
        up(x, y) {
          const d = drag;
          drag = null;
          if (!d) return;
          const w = api.stage.w;
          if (d.from >= 0) {
            // A block in the program: dropping it on another slot moves it, anywhere else (or a tap) takes it out.
            session.act({ type: 'remove', index: d.from });
            if (d.moved && y > progY - 14 && y < progY + 56) session.act({ type: 'add', block: d.block, at: insertAt(w, x) });
          } else if (!d.moved) session.act({ type: 'add', block: d.block });
          else if (y > progY - 20 && y < progY + 60) session.act({ type: 'add', block: d.block, at: insertAt(w, x) });
        },
      },
    };
  });
}

export const blockCode: MountableKind<BlockCodeSpec, BlockCodeAction, BlockCodeState> = { id: 'block-code', validate, create, solve, mount };
