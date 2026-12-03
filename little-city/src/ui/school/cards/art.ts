// The skill cards' art (minest; not upstream). Every skill gets a small animated drawing made from its own activity:
// the binary card lights the very lamps that make its number, the clock card turns from its start time to its answer,
// the pizza card cuts as many slices as its lesson asks. One motif per activity kind (./motifs-*.ts) reads the spec.
// The drawing is an SVG (viewBox 160×120) animated on a loop; `stillAt` pauses it on its poster frame (the thumbnail),
// `play` runs it (the opened card). Reduced motion keeps the poster.

import type { ActivitySpec, Skill } from '@/school/activity';
import { tr } from '@/school/i18n-en';
import { FONT_ART, INK, PAPER } from './ink-art';
import { MOTIFS_MATH } from './motifs-math';
import { MOTIFS_SCI } from './motifs-sci';
import { MOTIFS_WORDS } from './motifs-words';
import { rnd, seedOf } from './smil';
import { getKind } from '../activities/registry';
import '../activities/index';

export interface ArtCtx {
  /** The domain colour of the card. */
  c: string;
  /** The same colour, light, for fills. */
  tint: string;
  /** A seeded random: the same skill draws the same scatter. */
  rnd: () => number;
  lang: 'zh' | 'en';
  skill: Skill;
  /** The winning moves from the kind's own solver (the card acts them out), or [] when there is none. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sol: any[];
}

export interface Art {
  /** The SVG markup inside a 160×120 view. */
  body: string;
  /** Seconds in one loop. */
  T: number;
  /** The frame the thumbnail shows (seconds). */
  poster: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Motif = (spec: any, x: ArtCtx) => Art;

const MOTIFS: Readonly<Record<string, Motif>> = { ...MOTIFS_MATH, ...MOTIFS_SCI, ...MOTIFS_WORDS };

/** The kinds that have a drawing (tests check every skill's kind is here). */
export const ART_KINDS: readonly string[] = Object.keys(MOTIFS);

/** The spec a card draws: a sequence draws its first stage. */
export function artSpec(a: ActivitySpec): ActivitySpec {
  if (a.kind === 'seq' && Array.isArray(a.stages) && a.stages.length) return a.stages[0] as ActivitySpec;
  return a;
}

/** Mixes a colour toward white (k = 0 the colour, 1 white). */
export function lighten(hex: string, k: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const v = parseInt(m[1], 16);
  const ch = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => Math.round(c + (255 - c) * k));
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function fallback(x: ArtCtx): Art {
  return { body: `<text x="80" y="74" text-anchor="middle" font-size="44">${x.skill.icon}</text>`, T: 4, poster: 1 };
}

// Words in a spec are Chinese; the activities put them into English as they draw (tr, src/school/i18n-en.ts), so
// the card does the same with a copy of the spec. Keys that name things (a glyph, a map, a kind) stay as they are.
const KEEP = new Set(['kind', 'mode', 'glyph', 'map', 'shape', 'id', 'dir']);
function inLang<V>(v: V, lang: 'zh' | 'en', key = ''): V {
  if (lang !== 'en' || KEEP.has(key)) return v;
  if (typeof v === 'string') return tr(v, 'en') as V;
  if (Array.isArray(v)) return v.map((e) => inLang(e, lang)) as V;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, e]) => [k, inLang(e, lang, k)])) as V;
  return v;
}

/**
 * The spec in the card's language. A memory pair whose other half is a Latin word (pinyin, or the English word it
 * teaches: 水 ↔ shuǐ, 猫 ↔ cat) keeps its Chinese: that is what the card is about.
 */
function specIn(spec: ActivitySpec, lang: 'zh' | 'en'): ActivitySpec {
  const pairs = (spec as { pairs?: unknown }).pairs;
  if (lang !== 'en' || spec.kind !== 'memory-flip' || !Array.isArray(pairs)) return inLang(spec, lang);
  const word = (s: unknown): boolean => typeof s === 'string' && /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/.test(s);
  const keep = (a: unknown, b: unknown): unknown => (typeof a === 'string' && !word(b) ? tr(a, 'en') : a);
  return { ...inLang(spec, lang), pairs: pairs.map((pr) => (Array.isArray(pr) ? [keep(pr[0], pr[1]), keep(pr[1], pr[0])] : pr)) } as ActivitySpec;
}

/** The art of one skill, as markup (a whole <svg>), with its loop and poster time. */
export function artOf(skill: Skill, color: string, lang: 'zh' | 'en'): Art & { svg: string } {
  const spec = artSpec(skill.activity);
  let sol: unknown[] = [];
  try {
    sol = getKind(spec.kind)?.solve(spec) ?? [];
  } catch {
    sol = [];
  }
  const x: ArtCtx = { c: color, tint: lighten(color, 0.72), rnd: rnd(seedOf(skill.id)), lang, skill, sol };
  let art: Art;
  try {
    art = (MOTIFS[spec.kind] ?? fallback)(specIn(spec, lang), x);
  } catch {
    art = fallback(x);
  }
  const id = `g${seedOf(skill.id).toString(36)}`;
  const bg =
    `<defs><radialGradient id="${id}" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${PAPER}"/><stop offset="1" stop-color="${lighten(color, 0.8)}"/></radialGradient></defs>` +
    `<rect width="160" height="120" fill="url(#${id})"/>` +
    `<g opacity=".13" fill="${INK}">${dots()}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" class="lc-art-svg" font-family="${FONT_ART}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${bg}${art.body}</svg>`;
  return { ...art, svg };
}

let DOTS = '';
function dots(): string {
  if (DOTS) return DOTS;
  const out: string[] = [];
  for (let y = 10; y < 120; y += 20) for (let x = 10; x < 160; x += 20) out.push(`<circle cx="${x}" cy="${y}" r=".9"/>`);
  return (DOTS = out.join(''));
}

const reduce = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A live art element: the SVG inside a box, paused on its poster. */
export function artElement(skill: Skill, color: string, lang: 'zh' | 'en', cls = 'lc-art'): HTMLElement & { art: Art } {
  const a = artOf(skill, color, lang);
  const box = document.createElement('div') as unknown as HTMLElement & { art: Art };
  box.className = cls;
  box.innerHTML = a.svg;
  box.art = a;
  stillAt(box);
  return box;
}

function svgOf(box: HTMLElement): SVGSVGElement | null {
  return box.querySelector('svg');
}

/** Pauses the drawing on its poster frame. */
export function stillAt(box: HTMLElement & { art?: Art }, t?: number): void {
  const s = svgOf(box);
  if (!s || typeof s.pauseAnimations !== 'function') return;
  s.pauseAnimations();
  s.setCurrentTime(t ?? box.art?.poster ?? 0);
  box.removeAttribute('data-live');
}

/** Plays the drawing from the start (or keeps the poster when motion is reduced). */
export function play(box: HTMLElement & { art?: Art }): void {
  const s = svgOf(box);
  if (!s || typeof s.unpauseAnimations !== 'function' || reduce()) return;
  s.setCurrentTime(0);
  s.unpauseAnimations();
  box.setAttribute('data-live', '');
}
