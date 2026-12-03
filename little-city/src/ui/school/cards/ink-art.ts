// The paper-and-ink colours of the card art (minest): the town's palette (src/style/palette.ts), as plain strings so
// the motifs stay pure, plus a few shape helpers every motif uses.

import { at, esc } from './smil';

export const INK = '#3a2f2a';
export const PAPER = '#f2ede3';
export const WHITE = '#fdfaf3';
export const YELLOW = '#ffd96e';
export const RED = '#e56b58';
export const PINK = '#f4a3bf';
export const LEAF = '#9bcd76';
export const LEAF_DARK = '#6fab62';
export const SKY = '#a7d1f0';
export const SEA = '#8fc0ea';
export const GLASS = '#7b96cf';
export const WOOD = '#c99764';
export const SAND = '#f0e2b6';
export const STONE = '#dfd5c5';
export const ORANGE = '#eaa65c';
export const PURPLE = '#9a92b8';
export const GREY = '#c9c0b3';
export const FONT_ART = 'ui-rounded, "Hiragino Maru Gothic ProN", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

/** Ink line attributes. */
export const ink = (w = 2): string => ` stroke="${INK}" stroke-width="${w}"`;

/** A text in the card's ink. */
export function txt(x: number, y: number, s: string, size = 10, extra: Record<string, string | number> = {}, inner = ''): string {
  return `<text${at({ x, y, 'font-size': size, 'text-anchor': 'middle', fill: INK, 'font-weight': 700, ...extra })}>${inner}${esc(s)}</text>`;
}

/** A rounded box. */
export function box(x: number, y: number, w: number, h: number, fill: string, r = 4, sw = 1.8, inner = '', extra: Record<string, string | number> = {}): string {
  return `<rect${at({ x, y, width: w, height: h, rx: r, fill, stroke: INK, 'stroke-width': sw, ...extra })}>${inner}</rect>`;
}

/** Cuts a label to fit a narrow place. */
/** `s` cut to `max` wide, counting a CJK character as 1 and a Latin one as 0.58 (so English gets its fair room). */
export function short(s: string, max: number): string {
  if (textWidth(s) <= max) return s;
  let out = '';
  for (const ch of s) {
    if (textWidth(out + ch) > max - 1) break;
    out += ch;
  }
  return `${out.trimEnd() || [...s][0]}…`;
}

/** A label's visual width in units of a font size (CJK counts double). */
export function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += /[⺀-￿]/.test(ch) ? 1 : 0.58;
  return w;
}

/** The size that lets `s` fit `width` (no bigger than `max`). */
export const fit = (s: string, width: number, max: number, min = 5): number => Math.max(min, Math.min(max, width / Math.max(1, textWidth(s))));
