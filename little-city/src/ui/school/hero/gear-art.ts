// The drawn gear of the School City learner (minest; not upstream Little City). One small mesh for each piece of gear,
// in the learner's own figure units (the figure is 0.42 tall; src/parts/people/person.ts), built round the pivot of the
// piece it is worn on, so it is posed by that piece's matrix: head gear and cloak and pack on the body, the hand tool on
// the right arm, boots on the legs. Rarity makes a piece richer: tier 0 (common) is plain paper, tier 4 (legendary) is
// ornate and glows. The same skill always gives the same drawing (its colour is picked from the skill id).
//
// Pure: MeshBuilder only. Built once when the gear changes, never per frame.

import { hash } from '@/core/rand';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall, smoothLathe } from '@/gen/soft';
import { PALETTE } from '@/style/palette';
import { RARITIES, type Gear, type Slot } from '@/school/gear';

const ACCENTS = ['#e56b58', '#6d8ccf', '#ffd96e', '#7cbf9b', '#f4a3bf', '#c6b2ff', '#eaa65c', '#88c26b'] as const;
const GOLD = '#ffd96e';

/** 0 (common) to 4 (legendary). */
export const tierOf = (g: Pick<Gear, 'rarity'>): number => RARITIES.indexOf(g.rarity);
/** The piece's own colour, from the skill id. */
export const accentOf = (g: Pick<Gear, 'skillId'>): string => ACCENTS[hash(0x6ea4, g.skillId) % ACCENTS.length]!;

/** Which piece of the figure a gear mesh is worn on: an index into PIECES (body, legL, legR, armL, armR) or -1 for none. */
export type Wear = 0 | 1 | 2 | 3 | 4 | -1;

export interface GearArt {
  mesh: MeshData;
  wear: Wear;
  /** Where the piece pops in from, in the worn piece's own frame. */
  anchor: readonly [number, number, number];
}

type Draw = (b: MeshBuilder, tier: number, color: string, glow: boolean) => void;

/** A diamond (octahedron): reads from every side. */
function gem(b: MeshBuilder, x: number, y: number, z: number, r: number): void {
  b.at(translation3(x, y, z), () => b.lathe([[0, -r * 1.3], [r, 0], [0, r * 1.3]], { segments: 4, smooth: false }));
}
const translation3 = (x: number, y: number, z: number): number[] => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];

const hat: Draw = (b, tier, color, glow) => {
  b.setInk('gear').setPattern(PATTERN.none);
  const base = 0.4;
  if (tier === 0) {
    // A folded paper hat.
    b.setColor(color);
    b.lathe([[0.088, base], [0.07, base + 0.04], [0, base + 0.115]], { segments: 6, smooth: false });
  } else if (tier === 1) {
    // A headband with a feather.
    b.setColor(color);
    smoothLathe(b, [[0.086, base - 0.02], [0.088, base - 0.005], [0.084, base + 0.012]], { segments: 12, crease: 1 });
    b.setColor(PALETTE.white);
    b.at(translation3(0.07, base + 0.02, 0), () => b.rotateZ(-0.5).box([-0.006, 0, -0.012], [0.006, 0.09, 0.012]));
  } else if (tier === 2) {
    // A scholar's mortarboard with a tassel.
    b.setColor(PALETTE.metal);
    smoothLathe(b, [[0.07, base - 0.03], [0.074, base - 0.005], [0.07, base + 0.014]], { segments: 10, crease: 1 });
    b.setColor(color);
    b.box([-0.105, base + 0.012, -0.105], [0.105, base + 0.03, 0.105]);
    b.setColor(GOLD);
    b.box([0.09, base - 0.04, -0.01], [0.1, base + 0.014, 0.0]);
  } else {
    // A crown: a band with points; the top tier adds a gem on a spike and a ring of light above.
    b.setColor(tier === 3 ? color : GOLD);
    smoothLathe(b, [[0.088, base - 0.02], [0.09, base - 0.004], [0.086, base + 0.02]], { segments: 12, crease: 1 });
    const points = tier === 3 ? 5 : 7;
    for (let i = 0; i < points; i++) {
      const a = (i / points) * Math.PI * 2;
      b.at(translation3(Math.cos(a) * 0.082, base + 0.018, Math.sin(a) * 0.082), () => b.lathe([[0.016, 0], [0, 0.05 + (tier === 4 && i % 2 === 0 ? 0.03 : 0)]], { segments: 4, smooth: false }));
    }
    b.setColor(tier === 3 ? GOLD : color);
    if (tier === 4) {
      b.setPattern(PATTERN.glow);
      gem(b, 0, base + 0.085, 0, 0.022);
      // The ring of light over the crown.
      b.setColor('#fff3b0');
      b.lathe([[0.128, base + 0.17], [0.1, base + 0.17]], { segments: 18 });
      b.lathe([[0.1, base + 0.171], [0.128, base + 0.171]], { segments: 18 });
    } else {
      gem(b, 0, base + 0.03, 0.088, 0.012);
    }
  }
  void glow;
};

const cloak: Draw = (b, tier, color) => {
  // A cape hanging from the shoulders down the back, in paper-cut steps that widen toward the hem.
  b.setInk('gear').setPattern(PATTERN.cloth);
  b.setColor(color);
  const len = 0.15 + tier * 0.025;
  const steps = 3;
  for (let i = 0; i < steps; i++) {
    const y1 = 0.27 - (i * len) / steps;
    const y0 = 0.27 - ((i + 1) * len) / steps;
    const w = 0.07 + i * 0.012 + tier * 0.004;
    b.box([-w, y0, -0.092 - i * 0.012], [w, y1, -0.062 - i * 0.012]);
  }
  // The clasp at the throat, and a collar.
  b.setPattern(PATTERN.none);
  b.setColor(tier >= 2 ? GOLD : PALETTE.white);
  b.box([-0.03, 0.262, 0.044], [0.03, 0.276, 0.056]);
  if (tier >= 3) {
    b.setPattern(PATTERN.stripes);
    b.setColor(PALETTE.white);
    b.box([-0.07 - 0.024, 0.27 - len, -0.092 - 0.024], [0.07 + 0.024, 0.27 - len + 0.012, -0.062 - 0.024]);
  }
  if (tier === 4) {
    b.setPattern(PATTERN.glow);
    b.setColor('#fff3b0');
    for (let i = 0; i < 3; i++) gem(b, -0.04 + i * 0.04, 0.2 - (i % 2) * 0.05, -0.1, 0.008);
  }
};

const pack: Draw = (b, tier, color) => {
  b.setInk('gear').setPattern(PATTERN.cloth);
  b.setColor(color);
  b.box([-0.052, 0.12, -0.115], [0.052, 0.235, -0.06]);
  b.setColor(PALETTE.wood);
  b.box([-0.056, 0.205, -0.12], [0.056, 0.222, -0.058]);
  // Straps over the shoulders.
  b.setColor(PALETTE.metal);
  b.box([-0.05, 0.2, 0.04], [-0.036, 0.25, 0.058]);
  b.box([0.036, 0.2, 0.04], [0.05, 0.25, 0.058]);
  if (tier >= 1) {
    b.setColor(color);
    b.box([0.052, 0.13, -0.105], [0.082, 0.17, -0.075]);
  }
  if (tier >= 2) {
    // A rolled map, tied across the top.
    b.setColor(PALETTE.paper);
    b.at(translation3(0, 0.245, -0.09), () => b.rotateZ(Math.PI / 2).lathe([[0.016, -0.06], [0.016, 0.06]], { segments: 8 }));
  }
  if (tier >= 3) {
    // A little antenna with a ball.
    b.setColor(PALETTE.metal);
    b.box([-0.003, 0.235, -0.1], [0.003, 0.3, -0.094]);
    b.setColor(PALETTE.red);
    smoothBall(b, 0, 0.305, -0.097, 0.014, 0.014, 0.014, 6, 4);
  }
  if (tier === 4) {
    // Two small wings.
    b.setPattern(PATTERN.glow);
    b.setColor('#fff3b0');
    for (const s of [-1, 1]) {
      b.at(translation3(s * 0.06, 0.2, -0.1), () => b.rotateZ(s * -0.5).box([-0.012, 0, -0.004], [0.012, 0.13, 0.004]));
      b.at(translation3(s * 0.085, 0.19, -0.1), () => b.rotateZ(s * -0.9).box([-0.01, 0, -0.004], [0.01, 0.1, 0.004]));
    }
  }
};

const tool: Draw = (b, tier, color) => {
  // Held in the right hand (the arm's frame: the hand is at y = -0.108), pointing forward.
  b.setInk('gear').setPattern(PATTERN.none);
  const hy = -0.104;
  b.setColor(color);
  smoothBall(b, 0, hy, 0, 0.022, 0.02, 0.022, 7, 4);
  if (tier === 0) {
    // A pencil.
    b.setColor(PALETTE.yellow);
    b.box([-0.007, hy - 0.007, -0.02], [0.007, hy + 0.007, 0.12]);
    b.setColor(PALETTE.ink);
    b.box([-0.003, hy - 0.003, 0.12], [0.003, hy + 0.003, 0.145]);
  } else if (tier === 1) {
    // A book held open.
    b.setColor(PALETTE.white);
    b.box([-0.035, hy - 0.04, 0.012], [0.035, hy + 0.04, 0.026]);
    b.setColor(color);
    b.box([-0.038, hy - 0.043, 0.006], [0.038, hy + 0.043, 0.012]);
    b.setColor(PALETTE.ink);
    b.box([-0.025, hy + 0.01, 0.0265], [0.025, hy + 0.014, 0.028]);
    b.box([-0.025, hy - 0.012, 0.0265], [0.02, hy - 0.008, 0.028]);
  } else {
    // A wand (tier 2), a staff (3) or a staff with a lit orb (4), held upright beside the hand.
    const h = tier === 2 ? 0.17 : 0.28;
    b.setColor(PALETTE.wood);
    b.box([-0.006, hy - 0.05, 0.02], [0.006, hy + h, 0.032]);
    b.setColor(tier === 2 ? PALETTE.yellow : color);
    if (tier === 4) b.setPattern(PATTERN.glow);
    gem(b, 0, hy + h + 0.025, 0.026, tier === 2 ? 0.02 : 0.03);
    if (tier >= 3) {
      b.setPattern(PATTERN.none);
      b.setColor(GOLD);
      b.box([-0.022, hy + h - 0.012, 0.018], [0.022, hy + h - 0.004, 0.034]);
    }
  }
};

const bootOf = (side: -1 | 1): Draw => (b, tier, color) => {
  // The leg's frame: the hip is the origin and the foot is at y = -0.128; the leg is 0.044 wide and 0.05 deep.
  b.setInk('gear').setPattern(PATTERN.none);
  b.setColor(color);
  b.box([-0.026, -0.128, -0.03], [0.026, -0.082, 0.03]);
  b.box([-0.026, -0.128, 0.022], [0.026, -0.108, 0.058]);
  b.setColor(tier >= 2 ? GOLD : PALETTE.white);
  b.box([-0.029, -0.088, -0.033], [0.029, -0.078, 0.033]);
  if (tier >= 3) {
    // Wings at the ankle.
    b.setColor(PALETTE.white);
    b.at(translation3(side * 0.03, -0.09, -0.01), () => b.rotateZ(side * -0.7).box([-0.004, 0, -0.012], [0.004, 0.06, 0.012]));
    b.at(translation3(side * 0.03, -0.1, -0.01), () => b.rotateZ(side * -1.1).box([-0.004, 0, -0.01], [0.004, 0.045, 0.01]));
  }
  if (tier === 4) {
    b.setPattern(PATTERN.glow);
    b.setColor('#fff3b0');
    b.box([-0.03, -0.13, -0.034], [0.03, -0.126, 0.06]);
  }
};

const DRAW: Readonly<Record<Exclude<Slot, 'aura' | 'companion'>, { draw: Draw; wear: Wear; anchor: readonly [number, number, number] }>> = {
  head: { draw: hat, wear: 0, anchor: [0, 0.42, 0] },
  body: { draw: cloak, wear: 0, anchor: [0, 0.27, -0.05] },
  back: { draw: pack, wear: 0, anchor: [0, 0.18, -0.08] },
  hands: { draw: tool, wear: 4, anchor: [0, -0.1, 0.02] },
  feet: { draw: bootOf(1), wear: 1, anchor: [0, -0.1, 0] },
};

/** The mesh of a worn piece (not the aura or the companion, which move on their own: see aura and companion below). */
export function wornArt(g: Gear, side: -1 | 1 = 1): GearArt | null {
  if (g.slot === 'aura' || g.slot === 'companion') return null;
  const d = DRAW[g.slot];
  const b = new MeshBuilder({ ink: `hero:${g.slot}:${side}` });
  (g.slot === 'feet' ? bootOf(side) : d.draw)(b, tierOf(g), accentOf(g), tierOf(g) >= 3);
  return { mesh: b.build(), wear: g.slot === 'feet' ? (side === -1 ? 1 : 2) : d.wear, anchor: d.anchor };
}

/** The ring of light round the feet: more rings and brighter with rarity. Built at the ground, turned by the controller. */
export function auraMesh(g: Gear): MeshData {
  const tier = tierOf(g);
  const b = new MeshBuilder({ ink: 'hero:aura' });
  b.setInk('aura').setPattern(PATTERN.glow);
  const rings = 1 + Math.min(2, Math.floor(tier / 2));
  for (let i = 0; i < rings; i++) {
    const r1 = 0.2 + i * 0.07, r0 = r1 - 0.014;
    b.setColor(i === 0 ? accentOf(g) : i === 1 ? GOLD : '#ffffff');
    // Dashes, so the turn reads: 8 arcs with gaps.
    for (let k = 0; k < 8; k++) {
      const start = (k / 8) * Math.PI * 2 + i * 0.4;
      b.lathe([[r1, 0.004], [r0, 0.004]], { segments: 3, start, sweep: Math.PI / 5 });
      b.lathe([[r0, 0.0042], [r1, 0.0042]], { segments: 3, start, sweep: Math.PI / 5 });
    }
  }
  return b.build();
}

/** The companion: a little ink-and-paper creature (a round body, two ears, two dots for eyes). Grander with rarity. */
export function companionMesh(g: Gear): MeshData {
  const tier = tierOf(g);
  const color = accentOf(g);
  const b = new MeshBuilder({ ink: 'hero:companion' });
  b.setInk('companion').setPattern(PATTERN.none);
  const r = 0.05 + tier * 0.004;
  b.setColor(color);
  smoothBall(b, 0, r, 0, r, r * 0.92, r, 10, 6);
  // Ears.
  b.setColor(color);
  for (const s of [-1, 1]) b.at(translation3(s * r * 0.55, r * 1.7, 0), () => b.rotateZ(s * -0.35).lathe([[r * 0.34, 0], [0, r * 0.9]], { segments: 5, smooth: false }));
  // Eyes and a cheek.
  b.setInk('face').setColor(PALETTE.ink);
  for (const s of [-1, 1]) smoothBall(b, s * r * 0.36, r * 1.15, r * 0.9, r * 0.1, r * 0.12, r * 0.1, 5, 3);
  b.setColor(PALETTE.pink);
  for (const s of [-1, 1]) smoothBall(b, s * r * 0.62, r * 0.85, r * 0.82, r * 0.12, r * 0.08, r * 0.08, 5, 3);
  b.setInk('companion');
  if (tier >= 1) {
    // A scarf.
    b.setColor(PALETTE.white);
    b.lathe([[r * 0.98, r * 0.35], [r * 1.0, r * 0.62]], { segments: 10 });
  }
  if (tier >= 2) {
    // Small wings.
    b.setColor(PALETTE.white);
    for (const s of [-1, 1]) b.at(translation3(s * r * 1.0, r, -r * 0.2), () => b.rotateZ(s * -0.7).box([-r * 0.1, 0, -r * 0.05], [r * 0.1, r * 0.8, r * 0.05]));
  }
  if (tier >= 3) {
    // A horn.
    b.setColor(GOLD);
    b.at(translation3(0, r * 1.85, r * 0.2), () => b.lathe([[r * 0.18, 0], [0, r * 0.7]], { segments: 5, smooth: false }));
  }
  if (tier === 4) {
    b.setPattern(PATTERN.glow);
    b.setColor('#fff3b0');
    gem(b, 0, r * 2.9, 0.0, r * 0.2);
  }
  return b.build();
}

/** The loose bits of the effects, each its own small mesh. */
export type BitKind = 'star' | 'dot' | 'ink' | 'ring' | 'disc';
export const BIT_COLORS: readonly string[] = [GOLD, '#fff3b0', PALETTE.pink, '#9ec4ff', '#c6b2ff'];

export function bitMesh(kind: BitKind, color: string): MeshData {
  const b = new MeshBuilder({ ink: `hero:bit:${kind}` });
  b.setInk('bit');
  switch (kind) {
    case 'star':
      // A four-pointed star, flat, made of two crossed diamonds so it reads from any side.
      b.setPattern(PATTERN.glow).setColor(color);
      b.lathe([[0, -0.5], [0.16, 0], [0, 0.5]], { segments: 4, smooth: false });
      b.at([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1], () => b.lathe([[0, -0.5], [0.16, 0], [0, 0.5]], { segments: 4, smooth: false }));
      break;
    case 'dot':
      b.setPattern(PATTERN.glow).setColor(color);
      smoothBall(b, 0, 0, 0, 0.3, 0.3, 0.3, 6, 4);
      break;
    case 'ink':
      // A drop of ink.
      b.setPattern(PATTERN.none).setColor(PALETTE.ink);
      smoothBall(b, 0, 0, 0, 0.34, 0.34, 0.34, 6, 4);
      break;
    case 'ring':
      // A flat ring of light on the ground, 1 across (scaled by the effect), both sides drawn.
      b.setPattern(PATTERN.glow).setColor(color);
      b.lathe([[0.5, 0], [0.43, 0]], { segments: 24 });
      b.lathe([[0.43, 0.001], [0.5, 0.001]], { segments: 24 });
      break;
    case 'disc':
      // The ink splash: a flat dark blot with a few drops round it.
      b.setPattern(PATTERN.none).setColor(PALETTE.ink);
      b.lathe([[0.5, 0], [0.0, 0]], { segments: 14 });
      b.lathe([[0, 0.001], [0.5, 0.001]], { segments: 14 });
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + 0.3;
        const d = 0.62 + (i % 3) * 0.12;
        b.at(translation3(Math.cos(a) * d, 0, Math.sin(a) * d), () => {
          b.lathe([[0.09, 0], [0, 0]], { segments: 6 });
          b.lathe([[0, 0.001], [0.09, 0.001]], { segments: 6 });
        });
      }
      break;
  }
  return b.build();
}

/** The open book the learner holds up while studying at a school (in the body's frame, in front of the chest). */
export function bookMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'hero:book' });
  b.setInk('book').setPattern(PATTERN.none);
  b.setColor(PALETTE.red);
  b.box([-0.062, 0.15, 0.085], [0.062, 0.25, 0.094]);
  b.setColor(PALETTE.white);
  b.box([-0.058, 0.154, 0.094], [-0.002, 0.246, 0.101]);
  b.box([0.002, 0.154, 0.094], [0.058, 0.246, 0.101]);
  b.setColor(PALETTE.ink);
  for (let i = 0; i < 3; i++) {
    b.box([-0.05, 0.172 + i * 0.02, 0.101], [-0.012, 0.176 + i * 0.02, 0.1025]);
    b.box([0.012, 0.172 + i * 0.02, 0.101], [0.05, 0.176 + i * 0.02, 0.1025]);
  }
  return b.build();
}
