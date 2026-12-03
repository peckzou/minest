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

/** Shortens to what fits a width at a size (CJK counts double). */
export const cut = (s: string, w: number, size: number): string => {
  if (textWidth(s) * size <= w) return s;
  let out = '';
  for (const ch of s) {
    if (textWidth(out + ch + '…') * size > w) break;
    out += ch;
  }
  return `${out}…`;
};
/** Breaks `s` into at most `max` lines of `w` at `size` (words for Latin, characters for CJK); the last is cut. */
export function wrap(s: string, w: number, size: number, max = 2): string[] {
  const fits = (t: string): boolean => textWidth(t) * size <= w;
  if (fits(s)) return [s];
  if (max <= 1) return [cut(s, w, size)];
  const cjk = /[⺀-￿]/.test(s) && !/ /.test(s.trim());
  // Latin breaks after a space or a hyphen (Yellow-|orange); Chinese between any two characters
  const parts = cjk ? [...s] : s.split(/(?<=[\s-])/);
  const lines: string[] = [];
  let cur = '';
  let k = 0;
  const closing = /^[》」』）)、，。！？：；”’]/;
  for (; k < parts.length; k++) {
    const part = parts[k];
    // a closing mark never starts a line: it stays with the word before it
    if (cur && !fits((cur + part).trimEnd()) && !(cjk && closing.test(part))) {
      lines.push(cur.trimEnd());
      cur = '';
      if (lines.length === max - 1) break;
    }
    cur += part;
  }
  const rest = (lines.length === max - 1 ? parts.slice(k).join('') : cur).trim();
  lines.push(cut(rest, w, size));
  return lines.filter(Boolean).slice(0, max);
}
/** A chip whose label may take two lines (when it does not fit one); h is its height. */
/**
 * The biggest size (from `size` down to `min`) at which `s` breaks into lines that fit `w` and `h` without a cut;
 * at `min` the last line is cut.
 */
export function fitWrap(s: string, w: number, h: number, size: number, min = 5.6, most = 3): { lines: string[]; size: number } {
  const linesAt = (sz: number): number => Math.max(1, Math.min(most, Math.floor((h - 1.5) / (sz * 1.1))));
  for (let sz = size; sz >= min; sz -= 0.25) {
    const lines = wrap(s, w, sz, linesAt(sz));
    if (!lines.some((l) => l.endsWith('…') || textWidth(l) * sz > w + 0.5)) return { lines: balanced(s, lines, w, sz), size: sz };
  }
  return { lines: wrap(s, w, min, linesAt(min)).map((l) => cut(l, w, min)), size: min };
}

/** Lines of text centred on (cx, cy). */
export const lines = (cx: number, cy: number, ls: readonly string[], size: number, attrs: Record<string, string | number> = {}): string =>
  ls.map((l, i) => txt(cx, cy + size * 0.36 + (i - (ls.length - 1) / 2) * size * 1.1, l, size, attrs)).join('');

/** Chinese broken into lines of even length (not a full line and one lonely character), when that still fits. */
function balanced(s: string, ls: string[], w: number, size: number): string[] {
  const chars = [...s.trim()];
  if (ls.length < 2 || / /.test(s.trim()) || !/[⺀-￿]/.test(s)) return ls;
  const per = Math.ceil(chars.length / ls.length);
  const out: string[] = [];
  for (let i = 0; i < chars.length; i += per) out.push(chars.slice(i, i + per).join(''));
  // a closing mark never starts a line
  for (let i = 1; i < out.length; i++) while (/^[》」』）)、，。！？：；”’]/.test(out[i])) ((out[i - 1] += out[i][0]), (out[i] = out[i].slice(1)));
  return out.length === ls.length && out.every((l) => l && textWidth(l) * size <= w + 0.5) ? out : ls;
}
