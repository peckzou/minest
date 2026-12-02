// Coats (minest, not upstream): how the whole picture is painted. One choice repaints everything — land, buildings,
// people, sea — the way a Pocket City is painted in one manner throughout (.claude/skills/pocket-city: warm paper, flat
// colour, fine coloured ink, a painted wash on the water; the season, the weather and the hour change all of it at once).
//
// A coat is numbers only: the page's own look (LOOK, read every frame) and a last coat over the graded page in the
// composite shader. 'original' is the game as it is: the shader's branch is off and LOOK is upstream's.

import { LOOK } from './look';

export type CoatId = 'original' | 'pocket' | 'watercolour' | 'ink' | 'blueprint' | 'print';

export interface Coat {
  id: CoatId;
  name: string;
  zh: string;
  /** Changes to LOOK; the rest is as upstream has it. */
  look: Partial<Record<keyof typeof LOOK, number>>;
  /** The last coat, sRGB 0–1. */
  tint: readonly [number, number, number];
  sat: number;
  contrast: number;
  /** Two-tone: how much of the picture is redrawn between these two colours, by brightness. */
  duo: number;
  low: readonly [number, number, number];
  high: readonly [number, number, number];
  /** Uneven pigment, gathered along the edges of a colour. */
  wash: number;
  /** Coloured ink: a line takes this much of the colour it runs over (Pocket City's lines are never black). */
  inkTone: number;
  /** The ink, where it is not the hour's own. */
  ink: readonly [number, number, number] | null;
  /** The same manner in a room (city-room): a CSS filter. */
  css: string;
}

const hex = (h: string): readonly [number, number, number] => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const PLAIN = { tint: [1, 1, 1] as const, sat: 1, contrast: 1, duo: 0, low: [0, 0, 0] as const, high: [1, 1, 1] as const, wash: 0, inkTone: 0, ink: null };

export const COATS: readonly Coat[] = [
  { ...PLAIN, id: 'original', name: 'Pencil and ink', zh: '铅笔墨线', look: {}, css: '' },
  {
    ...PLAIN, id: 'pocket', name: 'Pocket City', zh: 'Pocket City',
    look: { hatch: 0, pencil: 0.3, paper: 0.55, wobble: 0.35, inkWidth: 0.95, inkWidthInner: 0.6, inkWidthFar: 0.7, inkCrease: 0.55 },
    tint: hex('#fff9ea'), sat: 0.94, contrast: 0.95, wash: 0.25, inkTone: 0.5, ink: hex('#51465a'), css: 'saturate(.94) sepia(.08)',
  },
  {
    ...PLAIN, id: 'watercolour', name: 'Watercolour', zh: '水彩',
    look: { hatch: 0.08, pencil: 0.25, paper: 1.6, wobble: 1.4, inkWidth: 0.9, inkWidthInner: 0.5, inkWidthFar: 0.6, inkSeam: 0.5, inkCrease: 0.35 },
    tint: hex('#fffdf6'), sat: 1.02, contrast: 0.9, wash: 1, inkTone: 0.72, ink: hex('#4d4a5c'), css: 'saturate(1.02) contrast(.92) brightness(1.04)',
  },
  {
    ...PLAIN, id: 'ink', name: 'Ink sketch', zh: '墨稿',
    look: { hatch: 1, hatchSpacing: 4.5, pencil: 1.2, paper: 1.2, wobble: 1.3, inkWidth: 1.7, inkWidthInner: 1 },
    sat: 0, contrast: 1.12, duo: 0.85, low: hex('#4a4038'), high: hex('#fbf6e8'), css: 'grayscale(1) sepia(.25) contrast(1.1)',
  },
  {
    ...PLAIN, id: 'blueprint', name: 'Blueprint', zh: '蓝图',
    look: { hatch: 0.25, pencil: 0.8, paper: 1.1, wobble: 0.5, inkWidth: 1.1, inkWidthInner: 0.7 },
    sat: 0, duo: 1, low: hex('#0f2f63'), high: hex('#3a6cb4'), ink: hex('#e8f2ff'), css: 'grayscale(1) sepia(1) hue-rotate(180deg) saturate(2.4) brightness(.8)',
  },
  {
    ...PLAIN, id: 'print', name: 'Evening print', zh: '晚霞版画',
    look: { hatch: 0.3, pencil: 0.6, paper: 1.3, wobble: 0.7, inkWidth: 1.4 },
    tint: hex('#fff0dc'), sat: 1.05, contrast: 1.08, duo: 0.42, low: hex('#5b3a6e'), high: hex('#ffd9a0'), wash: 0.35, inkTone: 0.2, ink: hex('#43264f'), css: 'sepia(.35) saturate(1.3) hue-rotate(-12deg)',
  },
];

const first: Record<string, number> = { ...(LOOK as unknown as Record<string, number>) };
let now: Coat = COATS[0]!;

/** minest: a base look value that every coat keeps unless the coat sets that key itself (a coat's own value wins).
    setCoat rebuilds LOOK from `first`, so a value written to LOOK alone (setStyle) is lost at the next setCoat. */
export function setBaseLook(key: string, value: number): void {
  first[key] = value;
  (LOOK as unknown as Record<string, number>)[key] = value;
}

/** The coat on the picture. */
export const coat = (): Coat => now;

/** Puts a coat on; an unknown id is the original. The next frame shows it. */
export function setCoat(id: unknown): Coat {
  now = COATS.find((c) => c.id === id) ?? COATS[0]!;
  Object.assign(LOOK, first, now.look);
  return now;
}
