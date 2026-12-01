// Small drawing controls for the batch B activity kinds (minest): a caption that wraps, text that shrinks to fit,
// a label chip and an integer slider. No DOM at import time.

import { T } from '@/school/i18n-en';
import { clamp, FONT, inkCircle, inkLine, inkRect, inkText, INK, PALETTE } from './ink';
import { type Box } from './widgets';

/** A rough width of `s` at `size` px: a CJK character is a full square, a Latin letter about 0.58 of it. */
export function estW(s: string, size: number): number {
  let w = 0;
  for (const ch of T(s)) w += (ch.codePointAt(0) ?? 0) > 255 ? size : size * 0.58;
  return w;
}

/** Text that shrinks (down to 9px) until it fits `maxW`. */
export function fitText(c: CanvasRenderingContext2D, text0: string, x: number, y: number, maxW: number, o: { size?: number; color?: string; align?: CanvasTextAlign; weight?: number; raw?: boolean } = {}): void {
  const text = o.raw ? text0 : T(text0);
  let size = o.size ?? 14;
  c.font = `${o.weight ?? 700} ${size}px ${FONT}`;
  const w = c.measureText(text).width;
  if (w > maxW) size = Math.max(9, Math.floor((size * maxW) / w));
  inkText(c, text, x, y, { ...o, size, raw: true });
}

/** The prompt at the top: one line, or two when it is too wide for the stage. Returns the y where content may start. */
export function drawCaption(c: CanvasRenderingContext2D, text0: string, w: number, color = INK): number {
  const text = T(text0);
  const max = w - 16;
  if (estW(text, 14) <= max) {
    fitText(c, text, w / 2, 18, max, { color });
    return 38;
  }
  let cut = Math.floor(text.length / 2);
  for (let d = 0; d < text.length / 2; d++) {
    const a = text.charAt(cut + d);
    const b = text.charAt(cut - d);
    if (a === ' ') {
      cut += d;
      break;
    }
    if (b === ' ') {
      cut -= d;
      break;
    }
    if (/[，。、；：？！,.;:?!]/.test(a)) {
      cut += d + 1;
      break;
    }
  }
  fitText(c, text.slice(0, cut).trim(), w / 2, 15, max, { color, size: 13 });
  fitText(c, text.slice(cut).trim(), w / 2, 33, max, { color, size: 13 });
  return 46;
}

/** A name tag: a small paper label. `lift` raises it while it is held. */
export function drawChip(c: CanvasRenderingContext2D, cx: number, cy: number, w: number, label: string, o: { fill?: string; lift?: boolean; size?: number; good?: boolean; h?: number; raw?: boolean } = {}): void {
  const h = o.h ?? 28;
  const lift = o.lift ? 4 : 0;
  c.save();
  if (o.lift) {
    c.fillStyle = 'rgba(58,47,42,0.2)';
    c.beginPath();
    c.roundRect(cx - w / 2 + 2, cy - h / 2 + 6, w, h, 8);
    c.fill();
  }
  inkRect(c, cx - w / 2, cy - h / 2 - lift, w, h, { fill: o.fill ?? PALETTE.white, width: o.good ? 2.6 : 2, color: o.good ? PALETTE.leafDark : INK, seed: Math.round(cx + cy) });
  fitText(c, label, cx, cy - lift + 1, w - 8, { size: o.size ?? 14, raw: o.raw });
  c.restore();
}

/** An integer slider track on `b` with the knob at fraction `f` (0 to 1). Returns the knob x. */
export function drawSlider(c: CanvasRenderingContext2D, b: Box, f: number, o: { color?: string; ticks?: number; hot?: boolean } = {}): number {
  const y = b.y + b.h / 2;
  const seed = Math.round(b.x + b.y);
  inkLine(c, b.x, y, b.x + b.w, y, { width: 6, color: 'rgba(58,47,42,0.22)', seed, wobble: 0.6 });
  for (let k = 0; k <= (o.ticks ?? 0); k++) {
    const x = b.x + (b.w * k) / (o.ticks ?? 1);
    inkLine(c, x, y - 7, x, y + 7, { width: 1.4, color: 'rgba(58,47,42,0.45)', seed: seed + k, wobble: 0.3 });
  }
  const kx = b.x + b.w * clamp(f, 0, 1);
  inkLine(c, b.x, y, kx, y, { width: 6, color: o.color ?? PALETTE.leaf, seed, wobble: 0.6 });
  inkCircle(c, kx, y, o.hot ? 14 : 12, { fill: PALETTE.white, width: 2.4, seed: seed + 9, wobble: 0.6 });
  return kx;
}

/** The integer 0..steps nearest to pointer x on the slider. */
export const sliderPick = (b: Box, x: number, steps: number): number => Math.round(clamp((x - b.x) / b.w, 0, 1) * steps);

/** A touch-friendly hit test for a slider: the track plus room for a thumb. */
export const hitSlider = (b: Box, x: number, y: number): boolean => x >= b.x - 18 && x <= b.x + b.w + 18 && y >= b.y - 10 && y <= b.y + b.h + 10;

const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** "H2O" as "H₂O". */
export const subscript = (s: string): string => s.replace(/\d/g, (d) => SUB.charAt(Number(d)));
