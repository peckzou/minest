// The pure part of the School City's learner character (minest; not upstream Little City): easing and squash curves,
// the jump, a walking path with smooth corners, picking a path node under the pointer, camera follow smoothing,
// the effect budget (reduced motion, quality tiers), the stat radar and the saved position. No DOM, no three.js,
// no storage except the one it is given, so it runs in Node tests. The character itself is src/ui/school/hero/.
//
// Nothing here allocates in a per-frame call: functions that run every frame write into an object the caller owns.

export const HERO_KEY = 'lc:school:hero';

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const easeOut = (t: number): number => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeIn = (t: number): number => Math.pow(clamp(t, 0, 1), 3);
export const easeInOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** 0 to 1, past 1 by about 10% and back (the game's `pop`). */
export const pop = (t: number): number => {
  const x = clamp(t, 0, 1) - 1;
  const c = 1.70158;
  return 1 + (c + 1) * x * x * x + c * x * x;
};
/** A swing that dies away: 0 at both ends. */
export const settle = (t: number): number => {
  const x = clamp(t, 0, 1);
  return Math.sin(x * Math.PI * 3) * Math.pow(1 - x, 2);
};
/** Frame-rate independent follow: the fraction of the gap to close this frame at `rate` per second. */
export const glideFactor = (rate: number, dt: number): number => 1 - Math.exp(-rate * Math.max(0, dt));
/** The shortest signed turn from angle a to angle b, radians. */
export function turnBetween(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
/** Squash and stretch keeps bulk (src/life/MOTION.md): a figure drawn `tall` high is drawn 1 + (1 - tall) * 0.55 wide. */
export const widthFor = (tall: number): number => 1 + (1 - tall) * 0.55;

// ---- the celebration jump: anticipation, launch, air, landing, settle ----

export const JUMP_SECONDS = 1.05;
export interface JumpFrame {
  /** Height above the ground, in figure heights. */
  lift: number;
  /** Vertical scale of the body (squash below 1, stretch above). */
  tall: number;
  /** 0 on the ground, 1 at the top: arms go up with it. */
  air: number;
}
/** The jump at time `t` seconds, written into `out`. */
export function jumpAt(t: number, out: JumpFrame, height = 0.9): JumpFrame {
  const u = clamp(t / JUMP_SECONDS, 0, 1);
  if (u < 0.2) {
    // Anticipation: crouch down, slowly at first.
    const k = easeInOut(u / 0.2);
    out.lift = 0;
    out.tall = 1 - 0.3 * k;
    out.air = 0;
  } else if (u < 0.32) {
    // Launch: the crouch springs out into a stretch.
    const k = easeOut((u - 0.2) / 0.12);
    out.lift = 0.1 * k * height;
    out.tall = 0.7 + 0.58 * k;
    out.air = k * 0.4;
  } else if (u < 0.78) {
    // Air: a parabola, stretch easing back to normal at the top, then a little stretch again falling.
    const k = (u - 0.32) / 0.46;
    out.lift = (0.1 + 4 * k * (1 - k) * 0.9) * height;
    out.tall = lerp(1.28, 1.0, easeOut(Math.min(1, k * 2))) + (k > 0.7 ? (k - 0.7) * 0.25 : 0);
    out.air = 0.4 + 0.6 * Math.sin(k * Math.PI);
  } else if (u < 0.9) {
    // Landing: a hard squash.
    const k = easeOut((u - 0.78) / 0.12);
    out.lift = 0;
    out.tall = 1.06 - 0.36 * k;
    out.air = 0.3 * (1 - k);
  } else {
    // Settle: back to rest with a small overshoot.
    const k = (u - 0.9) / 0.1;
    out.lift = 0;
    out.tall = 0.7 + 0.3 * pop(k);
    out.air = 0;
  }
  return out;
}

// ---- the effect budget ----

export interface Budget {
  /** Live particles at once. */
  particles: number;
  /** Idle aura particles (rare gear). */
  aura: boolean;
  /** The companion's trail and the footstep dust. */
  trail: boolean;
  /** Squash, jump, camera moves and flying cards. False under reduced motion: the effects fade instead. */
  motion: boolean;
  /** Multiplies the length of a sequence (reduced motion is short). */
  pace: number;
}
export function effectBudget(reducedMotion: boolean, low: boolean, phone: boolean): Budget {
  if (reducedMotion) return { particles: 0, aura: false, trail: false, motion: false, pace: 0.5 };
  if (low) return { particles: 16, aura: false, trail: false, motion: true, pace: 0.8 };
  if (phone) return { particles: 32, aura: true, trail: false, motion: true, pace: 1 };
  return { particles: 64, aura: true, trail: true, motion: true, pace: 1 };
}

/** The moments of an unlock sequence, seconds from its start (before the budget's pace). */
export interface Timeline {
  fly: number;
  flash: number;
  splash: number;
  jump: number;
  numbers: number;
  level: number;
  set: number;
  end: number;
}
export function timelineOf(levelUp: boolean, setDone: boolean, pace = 1): Timeline {
  const p = pace;
  const fly = 0.75 * p;
  // The crouch starts before the card lands, so the launch is the moment of the flash.
  const jump = Math.max(0, fly - JUMP_SECONDS * 0.2 * p);
  const level = fly + 0.55 * p;
  const set = level + (levelUp ? 1.0 * p : 0);
  const end = Math.max(jump + JUMP_SECONDS * p, level + (levelUp ? 1.5 * p : 0), set + (setDone ? 1.7 * p : 0)) + 0.4 * p;
  return { fly, flash: fly, splash: fly + 0.02 * p, jump, numbers: fly + 0.15 * p, level, set, end };
}

// ---- a walking path ----

export interface Path {
  /** Points, flat x, y, z. */
  p: Float32Array;
  /** Distance walked at each point, in cells (horizontal). */
  at: Float32Array;
  count: number;
  length: number;
}

/**
 * A path through points (flat x, y, z), the corners cut once (Chaikin) so a walk turns instead of snapping,
 * but the first and last point kept. Built once per walk, not per frame.
 */
export function makePath(points: ArrayLike<number>, smooth = true): Path {
  const n = Math.floor(points.length / 3);
  const src: number[] = [];
  for (let i = 0; i < n; i++) {
    if (smooth && i > 0 && i < n - 1) {
      const ax = points[(i - 1) * 3]!, ay = points[(i - 1) * 3 + 1]!, az = points[(i - 1) * 3 + 2]!;
      const bx = points[i * 3]!, by = points[i * 3 + 1]!, bz = points[i * 3 + 2]!;
      const cx = points[(i + 1) * 3]!, cy = points[(i + 1) * 3 + 1]!, cz = points[(i + 1) * 3 + 2]!;
      const straight = Math.abs((bx - ax) * (cz - bz) - (bz - az) * (cx - bx)) < 1e-6;
      if (!straight) {
        // Cut the corner at a quarter of each side.
        src.push(lerp(bx, ax, 0.3), lerp(by, ay, 0.3), lerp(bz, az, 0.3));
        src.push(lerp(bx, cx, 0.3), lerp(by, cy, 0.3), lerp(bz, cz, 0.3));
        continue;
      }
    }
    src.push(points[i * 3]!, points[i * 3 + 1]!, points[i * 3 + 2]!);
  }
  const count = src.length / 3;
  const p = new Float32Array(src);
  const at = new Float32Array(count);
  for (let i = 1; i < count; i++) at[i] = at[i - 1]! + Math.hypot(p[i * 3]! - p[(i - 1) * 3]!, p[i * 3 + 2]! - p[(i - 1) * 3 + 2]!);
  return { p, at, count, length: count ? at[count - 1]! : 0 };
}

export interface PathSample {
  x: number;
  y: number;
  z: number;
  /** The way the path runs here, radians about +Y (0 faces +Z, as the figure is drawn). */
  heading: number;
}
/** The point `s` cells along the path, written into `out` (its heading is left as it was on a path with no length). */
export function sampleAt(path: Path, s: number, out: PathSample): PathSample {
  if (path.count === 0) return out;
  if (path.count === 1) {
    out.x = path.p[0]!;
    out.y = path.p[1]!;
    out.z = path.p[2]!;
    return out;
  }
  const d = clamp(s, 0, path.length);
  let i = 1;
  while (i < path.count - 1 && path.at[i]! < d) i++;
  const a = i - 1;
  const span = path.at[i]! - path.at[a]!;
  const k = span > 1e-6 ? (d - path.at[a]!) / span : 1;
  const ax = path.p[a * 3]!, ay = path.p[a * 3 + 1]!, az = path.p[a * 3 + 2]!;
  const bx = path.p[i * 3]!, by = path.p[i * 3 + 1]!, bz = path.p[i * 3 + 2]!;
  out.x = lerp(ax, bx, k);
  out.y = lerp(ay, by, k);
  out.z = lerp(az, bz, k);
  if (span > 1e-6) out.heading = Math.atan2(bx - ax, bz - az);
  return out;
}

/**
 * The speed to walk at: it climbs to `top` by `accel`, and eases down so the walk ends at rest on the last point.
 * `remaining` is the distance left in cells.
 */
export function walkSpeed(current: number, remaining: number, top: number, accel: number, dt: number): number {
  const brake = Math.sqrt(Math.max(0, 2 * accel * 0.6 * remaining)) + 0.25;
  const want = Math.min(top, brake);
  return current < want ? Math.min(want, current + accel * dt) : Math.max(want, current - accel * 2.2 * dt);
}

export const WALK_SPEED = 2.1;
export const RUN_SPEED = 4.4;
/** A walk longer than this many cells is run. */
export const RUN_FROM = 10;

// ---- picking a node under the pointer ----

/**
 * The index of the node nearest to the ray (origin, unit direction), or -1 if none is within `reach`. Nodes are the
 * flat arrays of their foot points. Ties go to the one nearer the eye.
 */
export function pickNode(
  ox: number, oy: number, oz: number, dx: number, dy: number, dz: number,
  xs: ArrayLike<number>, ys: ArrayLike<number>, zs: ArrayLike<number>, count: number, reach = 0.75,
): number {
  let best = -1;
  let bestScore = Infinity;
  for (let i = 0; i < count; i++) {
    const px = xs[i]! - ox, py = ys[i]! - oy, pz = zs[i]! - oz;
    const t = px * dx + py * dy + pz * dz;
    const qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t;
    const dist = Math.sqrt(qx * qx + qy * qy + qz * qz);
    if (dist > reach) continue;
    const score = dist + t * 0.0005;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

/** The index of the node nearest a map point (horizontal distance), among those `ok` allows; -1 if none. */
export function nearestNode(
  x: number, z: number, xs: ArrayLike<number>, zs: ArrayLike<number>, count: number, ok?: (i: number) => boolean,
): number {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < count; i++) {
    if (ok && !ok(i)) continue;
    const d = (xs[i]! - x) * (xs[i]! - x) + (zs[i]! - z) * (zs[i]! - z);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

// ---- the camera follows ----

export interface Follow {
  x: number;
  y: number;
  z: number;
}
/** Moves `cam` toward `goal`; true while it is still moving visibly. Writes into `cam`. */
export function followStep(cam: Follow, goal: Follow, dt: number, rate = 3.2): boolean {
  const k = glideFactor(rate, dt);
  cam.x += (goal.x - cam.x) * k;
  cam.y += (goal.y - cam.y) * k;
  cam.z += (goal.z - cam.z) * k;
  return Math.abs(goal.x - cam.x) + Math.abs(goal.z - cam.z) > 0.004;
}

// ---- the saved place ----

export interface HeroSave {
  x: number;
  z: number;
  follow: boolean;
}
type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

export function readHero(storage: Store): HeroSave | null {
  try {
    const v = JSON.parse(storage?.getItem(HERO_KEY) ?? 'null') as { x?: unknown; z?: unknown; follow?: unknown } | null;
    if (!v || typeof v !== 'object') return null;
    if (typeof v.x !== 'number' || typeof v.z !== 'number' || !Number.isFinite(v.x) || !Number.isFinite(v.z)) return null;
    if (v.x < 0 || v.z < 0 || v.x > 4096 || v.z > 4096) return null;
    return { x: v.x, z: v.z, follow: v.follow === true };
  } catch {
    return null;
  }
}
export function writeHero(storage: Store, save: HeroSave): void {
  try {
    storage?.setItem(HERO_KEY, JSON.stringify({ x: Math.round(save.x * 100) / 100, z: Math.round(save.z * 100) / 100, follow: save.follow }));
  } catch {
    // A full or blocked store: the place lasts for this visit only.
  }
}

// ---- the stat radar ----

/** The points of the radar polygon of `values` (0..max each), as "x,y x,y ..." for an SVG polygon; axis 0 points up. */
export function radarPoints(values: readonly number[], max: number, cx: number, cy: number, r: number): string {
  const n = values.length;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const k = clamp(values[i]! / Math.max(1, max), 0, 1) * 0.9 + 0.1;
    pts.push(`${(cx + Math.cos(a) * r * k).toFixed(1)},${(cy + Math.sin(a) * r * k).toFixed(1)}`);
  }
  return pts.join(' ');
}
/** The end of axis `i` of `n` at radius `r`. */
export function radarAxis(i: number, n: number, cx: number, cy: number, r: number): [number, number] {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
}
