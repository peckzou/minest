// The moving pieces of My World's buildings (minest): banners, noren and pennants give in the wind, gears and stars turn,
// a coin spins, a page turns over, steam rises, a marquee's bulbs chase, a beacon goes round, fish swim past their
// portholes, bells and wind bells swing, clock hands go with the game's clock, a capstone glints in the sun.
// Posed on twos, as the rest of the town is; a landing bounce carries them.

import { compose, multiply, rotationX, rotationY, rotationZ, scaling, translation, type Mat4Like } from '@/core/mat4';
import { defineBehaviour, type Signals } from '../api';
import { carryOf } from '../feedback/carry';
import { Twos } from '../motion/twos';

const TAU = Math.PI * 2;
const tri = (x: number): number => 1 - Math.abs(((x % 1) + 1) % 1 * 2 - 1);
const ease = (x: number): number => x * x * (3 - 2 * x);

interface At {
  /** Seconds, with the piece's own phase. */
  s: number;
  /** 0–1, the piece's own. */
  r: number;
  signals: Signals;
  x: number;
  z: number;
  /** The piece's own heading in the world. */
  yaw: number;
}

/** A hanging thing in the wind: how far it leans, radians. */
function lean({ s, r, signals, x, z }: At, most: number): number {
  const w = signals.wind(x, z).strength;
  return (0.12 + w * 0.88) * most * (0.55 + 0.45 * Math.sin(s * 2.1 + r * 9)) + Math.sin(s * 3.7 + r * 5) * 0.03;
}
/** A bell rung now and then: a few swings, dying away. */
function ring({ s, r }: At, every: number): number {
  const t = (s + r * every) % every;
  return t < 3 ? Math.sin(t * 7) * 0.55 * (1 - t / 3) : 0;
}

/** The pose of a piece in its own frame, or null when it is not to be seen now. */
export function pose(piece: string, at: At): Mat4Like | null {
  const { s, r } = at, name = piece.replace(/-(l|r|\d)$/, '');
  switch (name) {
    case 'banner':
      return rotationX(-lean(at, 0.28));
    case 'noren':
      return rotationX(-lean(at, 0.45));
    case 'lantern':
      return compose(rotationZ(Math.sin(s * 1.9 + r * 6) * 0.06), rotationX(-lean(at, 0.3)));
    case 'chime':
      return compose(rotationX(lean(at, 0.5) * Math.sin(s * 4.3 + r * 7)), rotationZ(Math.sin(s * 3.1 + r * 4) * 0.12));
    case 'bell-front':
      return rotationZ(ring(at, 14));
    case 'coin':
      return compose(translation(0, Math.sin(s * 1.6) * 0.02, 0), rotationY(s * 2.2));
    case 'page': {
      // Lies open, then turns over, and is the next page.
      const t = (s / 3.2) % 1;
      return rotationY(-Math.PI * 0.92 * ease(Math.min(1, t / 0.45)));
    }
    case 'steam': {
      const t = (s / 2.4 + (piece.endsWith('-r') ? 0.5 : 0)) % 1;
      const k = Math.sin(t * Math.PI);
      return k < 0.06 ? null : compose(translation(Math.sin(t * 7 + r * 6) * 0.03, t * 0.34, 0.01), scaling(k * (0.6 + t)));
    }
    case 'bulbs-a':
      return Math.floor(s * 2.5) % 2 === 0 ? scaling(1.15) : scaling(0.72);
    case 'bulbs-b':
      return Math.floor(s * 2.5) % 2 === 1 ? scaling(1.15) : scaling(0.72);
    case 'star':
    case 'star-sign':
      return compose(translation(0, Math.sin(s * 1.3) * 0.015, 0), rotationY(s * 0.9));
    case 'beacon':
      return rotationY(s * 3.4);
    case 'gear':
      return rotationZ(s * 0.7);
    case 'gear-small':
      return rotationZ(-s * 1.15);
    case 'fish': {
      // To and fro across its porthole, facing the way it goes.
      const t = s / 5 + (piece.endsWith('-r') ? 0.4 : 0), u = tri(t), right = ((t % 1) + 1) % 1 < 0.5;
      return compose(translation((ease(u) - 0.5) * 0.1, Math.sin(s * 1.7 + r * 4) * 0.02, 0), rotationY(right ? Math.PI : 0), translation(0, 0, right ? -0.012 : 0));
    }
    case 'light':
      return (s * 0.7) % 1 < 0.55 ? scaling(1) : scaling(0.45);
    case 'cross':
      return scaling(1 + 0.07 * Math.max(0, Math.sin(s * 2.4)));
    case 'vane': {
      const w = at.signals.wind(at.x, at.z);
      return rotationY(Math.atan2(-w.dirZ, w.dirX) - at.yaw + Math.PI + Math.sin(s * 1.1 + r * 6) * 0.22 * (0.3 + w.strength));
    }
    case 'minute':
      return rotationZ(-at.signals.time.phase * 24 * TAU);
    case 'hour':
      return rotationZ(-at.signals.time.phase * 2 * TAU);
    case 'pennant':
    case 'dome-flag': {
      const w = at.signals.wind(at.x, at.z);
      return compose(rotationY(Math.atan2(-w.dirZ, w.dirX) - at.yaw + Math.sin(s * 2.6 + r * 6) * 0.35), rotationZ(Math.sin(s * 3.3 + r * 3) * 0.06 - (1 - w.strength) * 0.22));
    }
    case 'glint': {
      const t = (s + r * 5) % 4.5;
      return t < 0.9 && at.signals.time.isDay ? compose(scaling(Math.sin((t / 0.9) * Math.PI)), rotationY(t * 1.4)) : null;
    }
    default:
      return rotationY(0);
  }
}

export default defineBehaviour({
  actor: 'mw-mover',
  create(_item, ctx) {
    const b = ctx.instance.base;
    ctx.instance.setParams(1, ctx.rand('phase') * 6); // its lamps may light at night
    return { r: ctx.rand('phase'), twos: new Twos(ctx.rand('twos')), seen: true, carried: false, yaw: Math.atan2(-b[2]!, b[0]!) };
  },
  changed(state, ctx) {
    const b = ctx.instance.base;
    state.yaw = Math.atan2(-b[2]!, b[0]!);
  },
  update(state, dt, signals, ctx) {
    const step = state.twos.tick(dt);
    const carry = carryOf(ctx.stage, ctx.item.home);
    if (step === 0 && !carry && !state.carried) return;
    const base = ctx.instance.base;
    const p = pose(String(ctx.item.params?.piece ?? ''), { s: signals.time.seconds, r: state.r, signals, x: base[12]!, z: base[14]!, yaw: state.yaw });
    if ((p !== null) !== state.seen) {
      state.seen = p !== null;
      ctx.instance.setVisible(state.seen);
    }
    if (p) {
      const m = multiply(base, p);
      ctx.instance.setMatrix(carry ? multiply(carry, m) : m);
    }
    state.carried = carry !== null;
  },
});
