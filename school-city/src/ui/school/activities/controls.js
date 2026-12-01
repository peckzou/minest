import { T } from '../../../school/i18n-en.js';
import { clamp, FONT, inkCircle, inkLine, inkRect, inkText, INK, PALETTE } from './ink.js';
import './widgets.js';
export function estW(s, size) {
    let w = 0;
    for (const ch of T(s))w += (ch.codePointAt(0) ?? 0) > 255 ? size : size * 0.58;
    return w;
}
export function fitText(c, text0, x, y, maxW, o = {}) {
    const text = o.raw ? text0 : T(text0);
    let size = o.size ?? 14;
    c.font = `${o.weight ?? 700} ${size}px ${FONT}`;
    const w = c.measureText(text).width;
    if (w > maxW) size = Math.max(9, Math.floor(size * maxW / w));
    inkText(c, text, x, y, {
        ...o,
        size,
        raw: true
    });
}
export function drawCaption(c, text0, w, color = INK) {
    const text = T(text0);
    const max = w - 16;
    if (estW(text, 14) <= max) {
        fitText(c, text, w / 2, 18, max, {
            color
        });
        return 38;
    }
    let cut = Math.floor(text.length / 2);
    for(let d = 0; d < text.length / 2; d++){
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
    fitText(c, text.slice(0, cut).trim(), w / 2, 15, max, {
        color,
        size: 13
    });
    fitText(c, text.slice(cut).trim(), w / 2, 33, max, {
        color,
        size: 13
    });
    return 46;
}
export function drawChip(c, cx, cy, w, label, o = {}) {
    const h = o.h ?? 28;
    const lift = o.lift ? 4 : 0;
    c.save();
    if (o.lift) {
        c.fillStyle = 'rgba(58,47,42,0.2)';
        c.beginPath();
        c.roundRect(cx - w / 2 + 2, cy - h / 2 + 6, w, h, 8);
        c.fill();
    }
    inkRect(c, cx - w / 2, cy - h / 2 - lift, w, h, {
        fill: o.fill ?? PALETTE.white,
        width: o.good ? 2.6 : 2,
        color: o.good ? PALETTE.leafDark : INK,
        seed: Math.round(cx + cy)
    });
    fitText(c, label, cx, cy - lift + 1, w - 8, {
        size: o.size ?? 14,
        raw: o.raw
    });
    c.restore();
}
export function drawSlider(c, b, f, o = {}) {
    const y = b.y + b.h / 2;
    const seed = Math.round(b.x + b.y);
    inkLine(c, b.x, y, b.x + b.w, y, {
        width: 6,
        color: 'rgba(58,47,42,0.22)',
        seed,
        wobble: 0.6
    });
    for(let k = 0; k <= (o.ticks ?? 0); k++){
        const x = b.x + b.w * k / (o.ticks ?? 1);
        inkLine(c, x, y - 7, x, y + 7, {
            width: 1.4,
            color: 'rgba(58,47,42,0.45)',
            seed: seed + k,
            wobble: 0.3
        });
    }
    const kx = b.x + b.w * clamp(f, 0, 1);
    inkLine(c, b.x, y, kx, y, {
        width: 6,
        color: o.color ?? PALETTE.leaf,
        seed,
        wobble: 0.6
    });
    inkCircle(c, kx, y, o.hot ? 14 : 12, {
        fill: PALETTE.white,
        width: 2.4,
        seed: seed + 9,
        wobble: 0.6
    });
    return kx;
}
export const sliderPick = (b, x, steps)=>Math.round(clamp((x - b.x) / b.w, 0, 1) * steps);
export const hitSlider = (b, x, y)=>x >= b.x - 18 && x <= b.x + b.w + 18 && y >= b.y - 10 && y <= b.y + b.h + 10;
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const subscript = (s)=>s.replace(/\d/g, (d)=>SUB.charAt(Number(d)));
