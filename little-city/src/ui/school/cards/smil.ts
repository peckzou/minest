// A tiny storyboard kit for the skill cards' art (minest; not upstream). Every card is one SVG whose parts move on a
// shared loop of T seconds, written as SVG animation (SMIL) so that a card can be paused on any frame: the thumbnail is
// the same drawing stopped at its poster time (svg.pauseAnimations + setCurrentTime), the opened card plays it.
// Everything here builds strings; nothing touches the DOM, so Node can load it. Times are seconds within the loop.

export type Key = readonly [t: number, v: number | string];

const n = (x: number): string => String(Math.round(x * 1000) / 1000);
const EASE = '.42 0 .58 1';
const OUT = '.2 .8 .3 1';

/** Escapes text for SVG. */
export const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Attributes from an object (undefined and false are left out). */
export function at(a: Record<string, string | number | undefined | false>): string {
  return Object.entries(a)
    .filter(([, v]) => v !== undefined && v !== false)
    .map(([k, v]) => ` ${k}="${typeof v === 'number' ? n(v) : esc(String(v))}"`)
    .join('');
}

function frames(kf: readonly Key[], T: number): { times: string; values: string; segs: number } {
  const k = [...kf].sort((a, b) => a[0] - b[0]).map(([t, v]) => [Math.max(0, Math.min(T, t)), v] as const);
  if (!k.length) throw new Error('no keyframes');
  if (k[0][0] > 0) k.unshift([0, k[0][1]]);
  if (k[k.length - 1][0] < T) k.push([T, k[k.length - 1][1]]);
  // keyTimes must climb: nudge equal times apart
  for (let i = 1; i < k.length; i++) if (k[i][0] <= k[i - 1][0]) k[i] = [Math.min(T, k[i - 1][0] + 0.0005), k[i][1]];
  return { times: k.map(([t]) => n(t / T)).join(';'), values: k.map(([, v]) => (typeof v === 'number' ? n(v) : v)).join(';'), segs: k.length - 1 };
}

/** Animates one attribute through keyframes; `mode` 'ease' (default), 'out', 'linear' or 'discrete' (jumps). */
export function anim(attr: string, kf: readonly Key[], T: number, mode: 'ease' | 'out' | 'linear' | 'discrete' = 'ease'): string {
  const f = frames(kf, T);
  const spline = mode === 'ease' || mode === 'out' ? ` calcMode="spline" keySplines="${Array(f.segs).fill(mode === 'out' ? OUT : EASE).join(';')}"` : mode === 'discrete' ? ' calcMode="discrete"' : '';
  return `<animate attributeName="${attr}" dur="${n(T)}s" repeatCount="indefinite" keyTimes="${f.times}" values="${f.values}"${spline}/>`;
}

/** A transform animation (translate "x y", rotate "a cx cy", scale "s"). Put it in its own <g>. */
export function tf(type: 'translate' | 'rotate' | 'scale', kf: readonly Key[], T: number, mode: 'ease' | 'out' | 'linear' | 'discrete' = 'ease'): string {
  const f = frames(kf, T);
  const spline = mode === 'ease' || mode === 'out' ? ` calcMode="spline" keySplines="${Array(f.segs).fill(mode === 'out' ? OUT : EASE).join(';')}"` : mode === 'discrete' ? ' calcMode="discrete"' : '';
  return `<animateTransform attributeName="transform" type="${type}" dur="${n(T)}s" repeatCount="indefinite" keyTimes="${f.times}" values="${f.values}"${spline}/>`;
}

/** Opacity: hidden, fades in at t0, stays to t1, fades out (t1 defaults to the loop's end, where all fades together). */
export function show(t0: number, T: number, t1 = T - 0.45, fade = 0.22): string {
  if (t0 <= 0) return anim('opacity', [[0, 1], [t1, 1], [t1 + fade, 0]], T, 'linear');
  return anim('opacity', [[0, 0], [t0, 0], [t0 + fade, 1], [t1, 1], [t1 + fade, 0]], T, 'linear');
}

/** Pops in (scale from 0 with a little overshoot) at t0 around (x, y); the inner markup is drawn around (0, 0). */
export function pop(x: number, y: number, t0: number, T: number, inner: string, t1 = T - 0.45): string {
  const t = Math.max(0.001, t0);
  return `<g transform="translate(${n(x)} ${n(y)})"><g>${tf('scale', [[0, 0], [t, 0], [t + 0.22, 1.18], [t + 0.36, 1], [t1, 1], [t1 + 0.25, 0]], T, 'linear')}${inner}</g></g>`;
}

/** Moves a group through points [t, x, y]. The inner markup is drawn around (0, 0). */
export function walk(kf: readonly (readonly [number, number, number])[], T: number, inner: string, mode: 'ease' | 'out' | 'linear' = 'ease'): string {
  const k: Key[] = kf.map(([t, x, y]) => [t, `${n(x)} ${n(y)}`]);
  return `<g transform="translate(${n(kf[0][1])} ${n(kf[0][2])})">${tf('translate', k, T, mode)}${inner}</g>`;
}

/** Turns a group about (cx, cy) through angles [t, deg]. */
export function turn(kf: readonly Key[], cx: number, cy: number, T: number, inner: string, mode: 'ease' | 'out' | 'linear' = 'ease'): string {
  const k: Key[] = kf.map(([t, a]) => [t, `${a} ${n(cx)} ${n(cy)}`]);
  return `<g>${tf('rotate', k, T, mode)}${inner}</g>`;
}

/** Draws a stroke on between t0 and t1 (the path needs its length, or a little more). */
export function draw(len: number, t0: number, t1: number, T: number, end = T - 0.45): string {
  return ` stroke-dasharray="${n(len)} ${n(len)}" stroke-dashoffset="${n(len)}">${anim('stroke-dashoffset', [[0, len], [t0, len], [t1, 0], [end, 0], [end + 0.3, len]], T, 'ease')}`;
}

/** Texts that take turns: [t, text] — each shows from its time until the next one's. */
export function ticker(x: number, y: number, steps: readonly (readonly [number, string])[], T: number, attrs: Record<string, string | number> = {}): string {
  return steps
    .map(([t, s], i) => {
      const next = steps[i + 1]?.[0] ?? T - 0.45;
      const kf: Key[] = t <= 0 ? [[0, 1], [next, 0]] : [[0, 0], [t, 1], [next, 0]];
      return `<text${at({ x, y, ...attrs })}>${anim('opacity', kf, T, 'discrete')}${esc(s)}</text>`;
    })
    .join('');
}

/** A fill (or any attribute) that switches at given times: [t, value]. */
export const swap = (attr: string, kf: readonly Key[], T: number): string => anim(attr, kf, T, 'discrete');

/** A small seeded random generator (the same card always draws the same scatter). */
export function rnd(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A string's seed (stable across runs). */
export function seedOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A sparkle burst at (x, y) at time t. */
export function sparkle(x: number, y: number, t: number, T: number, color = '#ffd96e', r = 16): string {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => {
      const rad = (a * Math.PI) / 180;
      const x1 = Math.cos(rad) * r * 0.45, y1 = Math.sin(rad) * r * 0.45, x2 = Math.cos(rad) * r, y2 = Math.sin(rad) * r;
      return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`;
    })
    .join('');
  return `<g transform="translate(${n(x)} ${n(y)})"><g>${tf('scale', [[0, 0.2], [t, 0.2], [t + 0.35, 1.25], [t + 0.5, 1.25]], T, 'out')}${anim('opacity', [[0, 0], [t, 0], [t + 0.08, 1], [t + 0.55, 0]], T, 'linear')}${rays}</g></g>`;
}
