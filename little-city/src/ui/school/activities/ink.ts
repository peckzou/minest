// Hand-drawn helpers shared by every activity kind (minest): a canvas stage, a frame loop that stops when it
// should, pointer dragging, wobbly ink shapes in the paper palette, easing and a sparkle celebration.
// Nothing here runs at import time, so Node can load it.

import { T } from '@/school/i18n-en';
import { PALETTE } from '@/style/palette';

export { PALETTE };

export const INK = PALETTE.ink;
export const PAPER = PALETTE.paper;
export const WHITE = PALETTE.white;
export const GOOD = PALETTE.leafDark;
export const BAD = PALETTE.red;
export const HILITE = PALETTE.yellow;
export const FONT = 'ui-rounded, "Hiragino Maru Gothic ProN", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

// ---------- numbers

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeOutBack = (t: number): number => {
  const x = clamp(t, 0, 1) - 1;
  return 1 + 2.70158 * x * x * x + 1.70158 * x * x;
};
export const easeInOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

/** A small seeded random generator (mulberry32): the same seed draws the same wobble every frame. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- the stage

export interface Stage {
  readonly canvas: HTMLCanvasElement;
  readonly c: CanvasRenderingContext2D;
  /** Size in CSS pixels; changes when the host is resized. */
  readonly w: number;
  readonly h: number;
  destroy(): void;
}

/** Puts a canvas of `height` CSS pixels, as wide as `host`, into it. Draws in CSS pixels whatever the pixel ratio. */
export function createStage(host: HTMLElement, height: number, label: string): Stage {
  const canvas = document.createElement('canvas');
  canvas.className = 'lc-act-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', T(label));
  canvas.style.height = `${height}px`;
  host.append(canvas);
  const c = canvas.getContext('2d')!;
  let w = 0;
  const size = (): void => {
    w = Math.max(240, Math.round(host.clientWidth || canvas.clientWidth || 480));
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(height * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (host.clientWidth && Math.abs(host.clientWidth - w) > 1) size();
  }) : null;
  ro?.observe(host);
  return {
    canvas,
    c,
    get w() {
      return w;
    },
    h: height,
    destroy() {
      ro?.disconnect();
      canvas.remove();
    },
  };
}

/** Calls `draw(dt, t)` every frame until the returned stop() runs, or `guard` leaves the page. */
export function startLoop(guard: HTMLElement, draw: (dt: number, t: number) => void): () => void {
  let id = 0;
  let stopped = false;
  let last = 0;
  let t = 0;
  const step = (now: number): void => {
    if (stopped) return;
    if (!guard.isConnected) {
      stopped = true;
      return;
    }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    t += dt;
    draw(dt, t);
    id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return () => {
    stopped = true;
    cancelAnimationFrame(id);
  };
}

// ---------- the pointer

export interface PointerHandlers {
  /** Return true to start a drag (the pointer is then captured and move/up follow). */
  down(x: number, y: number): boolean;
  move(x: number, y: number, dragging: boolean): void;
  up(x: number, y: number): void;
}

/** Wires mouse, touch and pen on a canvas with the pointer captured during a drag; x and y are in CSS pixels. Returns the remover. */
export function onPointer(canvas: HTMLCanvasElement, h: PointerHandlers): () => void {
  let active: number | null = null;
  const at = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    const sx = r.width ? canvas.clientWidth / r.width : 1;
    return [(e.clientX - r.left) * sx, (e.clientY - r.top) * sx];
  };
  const down = (e: PointerEvent): void => {
    if (active !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const [x, y] = at(e);
    if (!h.down(x, y)) return;
    active = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // A pointer that is already gone: the drag simply ends.
    }
    e.preventDefault();
  };
  const move = (e: PointerEvent): void => {
    const [x, y] = at(e);
    if (active === null) h.move(x, y, false);
    else if (e.pointerId === active) h.move(x, y, true);
  };
  const end = (e: PointerEvent): void => {
    if (e.pointerId !== active) return;
    active = null;
    const [x, y] = at(e);
    h.up(x, y);
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  return () => {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', end);
    canvas.removeEventListener('pointercancel', end);
  };
}

// ---------- ink drawing

export interface InkStyle {
  color?: string;
  width?: number;
  /** Largest sideways wobble in pixels. */
  wobble?: number;
  seed?: number;
  fill?: string;
}

/** A hand-drawn line: a slightly bent curve; the same seed always bends the same way. */
export function inkLine(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, s: InkStyle = {}): void {
  const r = rng(s.seed ?? Math.round(x1 * 7 + y1 * 13 + x2 * 3 + y2 * 5));
  const wob = s.wobble ?? 1.6;
  const mx = (x1 + x2) / 2 + (r() - 0.5) * 2 * wob;
  const my = (y1 + y2) / 2 + (r() - 0.5) * 2 * wob;
  c.beginPath();
  c.moveTo(x1 + (r() - 0.5) * wob, y1 + (r() - 0.5) * wob);
  c.quadraticCurveTo(mx, my, x2 + (r() - 0.5) * wob, y2 + (r() - 0.5) * wob);
  c.strokeStyle = s.color ?? INK;
  c.lineWidth = s.width ?? 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

/** A hand-drawn rectangle (filled first when `fill` is given). */
export function inkRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, s: InkStyle = {}): void {
  const seed = s.seed ?? Math.round(x * 3 + y * 7 + w + h);
  if (s.fill) {
    c.fillStyle = s.fill;
    c.beginPath();
    c.roundRect(x, y, w, h, 6);
    c.fill();
  }
  inkLine(c, x, y, x + w, y, { ...s, fill: undefined, seed });
  inkLine(c, x + w, y, x + w, y + h, { ...s, fill: undefined, seed: seed + 1 });
  inkLine(c, x + w, y + h, x, y + h, { ...s, fill: undefined, seed: seed + 2 });
  inkLine(c, x, y + h, x, y, { ...s, fill: undefined, seed: seed + 3 });
}

/** A hand-drawn circle: a closed ring with a radius that drifts a little. */
export function inkCircle(c: CanvasRenderingContext2D, cx: number, cy: number, radius: number, s: InkStyle = {}): void {
  const r = rng(s.seed ?? Math.round(cx * 5 + cy * 11 + radius));
  const wob = s.wobble ?? 1.2;
  const n = 28;
  const phase = r() * Math.PI * 2;
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = phase + (i / n) * Math.PI * 2;
    const rad = radius + (i === n ? 0 : (r() - 0.5) * 2 * wob);
    const x = cx + Math.cos(a) * (i === n ? radius : rad);
    const y = cy + Math.sin(a) * (i === n ? radius : rad);
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
  if (s.fill) {
    c.fillStyle = s.fill;
    c.fill();
  }
  c.strokeStyle = s.color ?? INK;
  c.lineWidth = s.width ?? 2;
  c.lineJoin = 'round';
  c.stroke();
}

export function inkText(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  o: { size?: number; align?: CanvasTextAlign; color?: string; weight?: number; raw?: boolean } = {},
): void {
  c.font = `${o.weight ?? 700} ${o.size ?? 14}px ${FONT}`;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.color ?? INK;
  c.fillText(o.raw ? text : T(text), x, y);
}

/** Paper with faint ruled lines, the background of every activity. */
export function paintPaper(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.fillStyle = PAPER;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(58,47,42,0.07)';
  c.lineWidth = 1;
  for (let y = 24; y < h; y += 24) {
    c.beginPath();
    c.moveTo(0, y + 0.5);
    c.lineTo(w, y + 0.5);
    c.stroke();
  }
}

// ---------- the celebration

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  hue: number;
}

const SPARK_COLORS = [PALETTE.yellow, PALETTE.pink, PALETTE.leaf, PALETTE.glass, PALETTE.magic, PALETTE.red];

/** Sparkles that burst from a point, then `onDone` after a moment (at once, once, with reduced motion). */
export class Celebration {
  private sparks: Spark[] = [];
  private age = -1;
  private fired = false;
  private readonly seed = rng(7);
  private readonly onDone: () => void;
  private readonly reduceMotion: boolean;
  constructor(onDone: () => void, reduceMotion: boolean) {
    this.onDone = onDone;
    this.reduceMotion = reduceMotion;
  }

  get active(): boolean {
    return this.age >= 0;
  }

  start(x: number, y: number): void {
    if (this.active) return;
    this.age = 0;
    if (this.reduceMotion) return;
    for (let i = 0; i < 46; i++) {
      const a = this.seed() * Math.PI * 2;
      const v = 60 + this.seed() * 220;
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: 0.6 + this.seed() * 0.7, hue: Math.floor(this.seed() * SPARK_COLORS.length) });
    }
  }

  update(dt: number): void {
    if (!this.active) return;
    this.age += dt;
    for (const s of this.sparks) {
      s.life += dt;
      s.vy += 380 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    this.sparks = this.sparks.filter((s) => s.life < s.max);
    if (!this.fired && this.age >= (this.reduceMotion ? 0.35 : 1.0)) {
      this.fired = true;
      this.onDone();
    }
  }

  draw(c: CanvasRenderingContext2D): void {
    for (const s of this.sparks) {
      const k = 1 - s.life / s.max;
      c.globalAlpha = clamp(k * 1.4, 0, 1);
      c.fillStyle = SPARK_COLORS[s.hue]!;
      const r = 2 + 3 * k;
      c.beginPath();
      c.moveTo(s.x, s.y - r * 1.6);
      c.lineTo(s.x + r * 0.5, s.y - r * 0.5);
      c.lineTo(s.x + r * 1.6, s.y);
      c.lineTo(s.x + r * 0.5, s.y + r * 0.5);
      c.lineTo(s.x, s.y + r * 1.6);
      c.lineTo(s.x - r * 0.5, s.y + r * 0.5);
      c.lineTo(s.x - r * 1.6, s.y);
      c.lineTo(s.x - r * 0.5, s.y - r * 0.5);
      c.closePath();
      c.fill();
    }
    c.globalAlpha = 1;
  }
}
