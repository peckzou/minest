import { at, esc } from './smil.js';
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
export const ink = (w = 2)=>` stroke="${INK}" stroke-width="${w}"`;
export function txt(x, y, s, size = 10, extra = {}, inner = '') {
    return `<text${at({
        x,
        y,
        'font-size': size,
        'text-anchor': 'middle',
        fill: INK,
        'font-weight': 700,
        ...extra
    })}>${inner}${esc(s)}</text>`;
}
export function box(x, y, w, h, fill, r = 4, sw = 1.8, inner = '', extra = {}) {
    return `<rect${at({
        x,
        y,
        width: w,
        height: h,
        rx: r,
        fill,
        stroke: INK,
        'stroke-width': sw,
        ...extra
    })}>${inner}</rect>`;
}
export function short(s, max) {
    if (textWidth(s) <= max) return s;
    let out = '';
    for (const ch of s){
        if (textWidth(out + ch) > max - 1) break;
        out += ch;
    }
    return `${out.trimEnd() || [
        ...s
    ][0]}…`;
}
export function textWidth(s) {
    let w = 0;
    for (const ch of s)w += /[⺀-￿]/.test(ch) ? 1 : 0.58;
    return w;
}
export const fit = (s, width, max, min = 5)=>Math.max(min, Math.min(max, width / Math.max(1, textWidth(s))));
