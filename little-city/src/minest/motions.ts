// How what is set out from the backpack moves (minest). The library's models stand still; here each is given what its
// kind does in a drawn town: islands and balloons hang and drift, globes and gems turn, plants and cloth give in the
// town's own wind, boats rock, balls hop, clocks tick, engines shake; fires smoke and throw sparks, pots steam, fountains
// play, treasures glint, tall towers blink at night. Pure; posed on twos by src/minest/decor.ts.

import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Mat4Like } from '@/core/mat4';
import type { ModelInfo } from './models';

export type Move = 'drive' | 'sail' | 'fly' | 'bob' | 'spin' | 'sway' | 'rock' | 'hop' | 'beat' | 'tick' | 'shake' | null;
export type Fx = 'smoke' | 'steam' | 'spark' | 'water' | 'glint' | 'beacon' | null;
export interface Motion {
  move: Move;
  fx: readonly Exclude<Fx, null>[];
}

const any = (...words: string[]): RegExp => new RegExp(words.join('|'), 'i');
const MOVES: readonly [Exclude<Move, null>, RegExp][] = [
  ['tick', any('\\bclock', 'metronome', 'hourglass', 'pendulum', 'sundial', '摆钟', '座钟', '沙漏', 'retype', 'split.?flap', 'flip')],
  ['drive', any('compact car', 'sports car', '\\btaxi', '\\bbus\\b', '\\btruck', 'bicycle', 'scooter', 'tractor', '\\btram\\b', 'locomotive', 'fire engine', 'ambulance', 'rickshaw')],
  ['sail', any('yacht', 'sailboat', 'gondola', '\\bcanoe', '\\bkayak', 'punt\\b', 'speedboat', 'submarine', '撑篙船')],
  ['fly', any('hot air balloon', 'airship', '\\bufo\\b', 'quadcopter', '\\bdrone', 'propeller airplane', 'helicopter', 'communications satellite', 'rocket ship', '\\bkite')],
  ['rock', any('\\bboat', '\\bship\\b', 'sail', 'gondola', 'punt\\b', 'rocking', '\\bswing', 'cradle', 'hammock', '\\bbuoy', 'canoe', 'kayak', 'yacht', 'ferry', '撑篙船', '摇椅', '秋千')],
  ['bob', any('balloon', 'airship', '\\bufo\\b', 'drone', '\\bcloud', 'jellyfish', 'hover', 'levitat', 'floating', 'rocket', 'satellite', 'airplane', 'aircraft', '\\bplane\\b', 'helicopter', 'space station')],
  ['spin', any('globe', 'planet', 'crystal', '\\bgem', 'diamond', 'trophy', 'holo', '\\borb\\b', '\\batom', '\\bdna', 'galaxy', 'orrery', 'solar', '\\bcoin', 'vinyl', 'record', 'compass', 'gyro', 'armillary', 'medal', 'carousel', 'turntable', 'ferris', 'rolodex', 'paternoster', 'drum', 'mobile\\b', 'turbine', 'windmill', 'gear', 'radar', '地球仪', '旋转', '转')],
  ['sway', any('tree', 'plant', 'flower', 'bamboo', '\\bpalm', '\\bfern', 'grass', 'banner', '\\bflag', 'lantern', 'chime', 'bonsai', 'topiary', '\\bivy', 'leaf', 'leaves', 'umbrella', 'parasol', '\\bkite', 'curtain', 'tapestry', 'garden', 'hedge', 'reed', 'rose', 'tulip', 'orchid', 'cactus', 'bell\\b', '旗', '灯笼', '提灯', '花', '三角梅', '牛铃', '树', '窗帘')],
  ['hop', any('basketball', 'soccer', 'football', 'tennis', 'baseball', 'volleyball', '\\bball\\b', 'frog', 'rabbit', '\\btoy', 'teddy', 'jack.in')],
  ['beat', any('\\bheart', 'speaker', 'subwoofer', '\\bpet\\b', '\\bcat\\b', '\\bdog\\b', 'bird', 'jukebox', 'gramophone', 'radio', 'piano', 'guitar', 'violin', '钢琴', '留声机')],
  ['shake', any('\\bcar\\b', '\\bbus\\b', 'train', 'tram', 'truck', 'taxi', 'bicycle', '\\bbike', 'scooter', 'motor', 'tractor', 'engine', 'robot', 'printer', 'washing')],
];
const FX: readonly [Exclude<Fx, null>, RegExp][] = [
  ['smoke', any('camp.?fire', '\\bfire\\b', 'fireplace', 'fire.?pit', 'chimney', 'factory', 'grill', '\\bbbq', 'barbecue', '\\boven', '\\bkiln', 'forge', 'volcano', 'smok', 'locomotive', 'steam train', 'cooling tower', 'power plant', 'incense', 'hearth', '篝火', '壁炉')],
  ['spark', any('camp.?fire', '\\bfire\\b', 'fireplace', 'fire.?pit', 'torch', 'candle', 'firework', 'forge', 'sparkler', 'brazier', '篝火', '烛')],
  ['steam', any('coffee', '\\btea\\b', 'teapot', 'teacup', '\\bcup\\b', '\\bsoup', 'ramen', 'noodle', 'kettle', 'hot pot', 'espresso', '\\bmug', 'geyser', 'hot spring', '咖啡', '茶壶', '茶杯')],
  ['water', any('fountain(?! pen)', 'waterfall', 'cascade', 'hydrant', 'birdbath', 'water feature', '\\bwell\\b', '喷泉', '瀑布')],
  ['glint', any('trophy', 'crystal', '\\bgem', 'diamond', 'crown', 'treasure', '\\bgold', 'jewel', 'magic', 'holo', 'award', 'mirror', 'medal', 'vitrine', 'display case', 'glass', 'star\\b', 'neon', 'aurora', '展柜', '镀金')],
];

const TALL = any('tower', 'skyscraper', 'spire', 'needle', 'burj', 'empire', 'petronas', 'taipei', 'shanghai', '摩天', '电视塔', '高塔');

/** What a model does, from its name and kind. */
export function motionOf(m: Pick<ModelInfo, 'k' | 'n' | 's' | 'c' | 'd'>): Motion {
  const name = `${m.n} ${m.s}`;
  const fx = FX.filter(([, re]) => re.test(name)).map(([f]) => f);
  if (m.k === 'subisland' || m.k === 'world' || m.k === 'center') return { move: 'bob', fx: fx.filter((f) => f !== 'steam') };
  if (m.k === 'building' || m.k === 'diorama') {
    // A building stands still; a tall one has its light.
    const tall = m.k === 'building' && m.d[1] >= 0.55 && TALL.test(name);
    return { move: null, fx: [...fx.filter((f) => f === 'smoke' || f === 'water'), ...(tall ? (['beacon'] as const) : [])] };
  }
  return { move: MOVES.find(([, re]) => re.test(name))?.[0] ?? null, fx };
}

export interface WindNow {
  strength: number;
}

/** A model's pose at a time, in its own frame (its foot at y = 0, one unit its longest side); `r` is its own 0–1. */
export function movePose(move: Move, s: number, r: number, wind: WindNow, onWater = false): Mat4Like {
  if (onWater || move === 'rock') return compose(translation(0, Math.sin(s * 1.5 + r * 6) * 0.012, 0), rotationZ(Math.sin(s * 1.1 + r * 5) * 0.05), rotationX(Math.sin(s * 0.8 + r * 3) * 0.03));
  switch (move) {
    case 'fly':
    case 'bob':
      return compose(translation(0, 0.05 + Math.sin(s * 0.9 + r * 6) * 0.03, 0), rotationY(Math.sin(s * 0.25 + r * 6) * 0.12));
    case 'spin':
      return rotationY((s * 0.6 + r * 6) % (Math.PI * 2));
    case 'sway': {
      const lean = (0.25 + wind.strength) * 0.055;
      return compose(rotationZ(lean * (0.5 + Math.sin(s * 1.9 + r * 8) * 0.6)), rotationX(Math.sin(s * 1.4 + r * 4) * lean * 0.6));
    }
    case 'hop': {
      const t = (s * 0.9 + r) % 2.6, up = t < 1 ? Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t) * 0.35 : 0;
      return compose(translation(0, up, 0), scaling(1 + (up === 0 ? 0 : 0.02), 1 - (up > 0 && up < 0.04 ? 0.08 : 0), 1));
    }
    case 'beat': {
      const t = (s * 1.1 + r) % 1, k = 1 + 0.035 * Math.max(0, Math.sin(t * Math.PI * 4)) * (1 - t);
      return scaling(k, 2 - k, k);
    }
    case 'tick':
      return rotationZ(Math.sign(Math.sin((s + r) * Math.PI)) * 0.022);
    case 'drive':
    case 'shake':
      return compose(translation(0, Math.abs(Math.sin(s * 9 + r * 4)) * 0.006, 0), rotationZ(Math.sin(s * 7 + r * 6) * 0.006));
    default:
      return rotationY(0);
  }
}

/** How many small pieces an effect has. */
export const PIECES: Readonly<Record<Exclude<Fx, null>, number>> = { smoke: 3, steam: 2, spark: 4, water: 5, glint: 2, beacon: 1 };

/** One piece of an effect: where (world units from the model's middle; the model is w wide and h tall) and how big, or null when out of sight. */
export function fxPose(fx: Exclude<Fx, null>, i: number, s: number, r: number, w: number, h: number, wind: { dirX: number; dirZ: number; strength: number }, night: boolean): { x: number; y: number; z: number; k: number; turn: number } | null {
  const n = PIECES[fx], seed = r * 7 + i * 2.4;
  switch (fx) {
    case 'smoke':
    case 'steam': {
      const t = (s / (fx === 'smoke' ? 3.4 : 2.2) + i / n + r) % 1, k = Math.sin(t * Math.PI);
      if (k < 0.08) return null;
      const far = t * t * (0.35 + wind.strength * 0.9), rise = fx === 'smoke' ? 0.95 : 0.4;
      return { x: wind.dirX * far + Math.sin(seed) * 0.05, y: h * (fx === 'smoke' ? 0.85 : 1) + t * rise, z: wind.dirZ * far + Math.cos(seed) * 0.05, k: (fx === 'smoke' ? 0.26 : 0.12) * (0.4 + t) * k, turn: seed };
    }
    case 'spark': {
      const t = (s / 0.9 + i / n + r) % 1;
      return { x: Math.sin(seed * 3 + Math.floor(s / 0.9 + i / n + r) * 1.7) * w * 0.22, y: h * 0.45 + t * 0.42, z: Math.cos(seed * 5 + Math.floor(s / 0.9 + i / n + r) * 2.3) * w * 0.22, k: 0.1 * (1 - t), turn: s * 3 + seed };
    }
    case 'water': {
      const t = (s / 1.1 + i / n + r) % 1, a = seed * 2.6;
      return { x: Math.cos(a) * t * w * 0.32, y: h + 0.1 + (0.45 * t - 0.75 * t * t) * 0.9, z: Math.sin(a) * t * w * 0.32, k: 0.75 + 0.5 * Math.sin(t * Math.PI), turn: 0 };
    }
    case 'glint': {
      const t = (s + seed) % 3.6;
      if (t > 0.8) return null;
      const a = seed * 5 + Math.floor((s + seed) / 3.6) * 2.1;
      return { x: Math.cos(a) * w * 0.34, y: h * (0.5 + 0.45 * Math.abs(Math.sin(a * 1.7))), z: Math.sin(a) * w * 0.34, k: 0.24 * Math.sin((t / 0.8) * Math.PI), turn: t * 3 };
    }
    case 'beacon':
      return (s * 0.75 + r) % 1 < (night ? 0.6 : 0.3) ? { x: 0, y: h + 0.03, z: 0, k: night ? 1.5 : 1, turn: 0 } : null;
  }
}
