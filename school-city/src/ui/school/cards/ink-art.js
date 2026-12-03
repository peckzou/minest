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
export const cut = (s, w, size)=>{
    if (textWidth(s) * size <= w) return s;
    let out = '';
    for (const ch of s){
        if (textWidth(out + ch + '…') * size > w) break;
        out += ch;
    }
    return `${out}…`;
};
export function wrap(s, w, size, max = 2) {
    const fits = (t)=>textWidth(t) * size <= w;
    if (fits(s)) return [
        s
    ];
    if (max <= 1) return [
        cut(s, w, size)
    ];
    const cjk = /[⺀-￿]/.test(s) && !/ /.test(s.trim());
    const parts = cjk ? [
        ...s
    ] : s.split(/(?<=[\s-])/);
    const lines = [];
    let cur = '';
    let k = 0;
    const closing = /^[》」』）)、，。！？：；”’]/;
    for(; k < parts.length; k++){
        const part = parts[k];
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
export function fitWrap(s, w, h, size, min = 5.6, most = 3) {
    const linesAt = (sz)=>Math.max(1, Math.min(most, Math.floor((h - 1.5) / (sz * 1.1))));
    for(let sz = size; sz >= min; sz -= 0.25){
        const lines = wrap(s, w, sz, linesAt(sz));
        if (!lines.some((l)=>l.endsWith('…') || textWidth(l) * sz > w + 0.5)) return {
            lines: balanced(s, lines, w, sz),
            size: sz
        };
    }
    return {
        lines: wrap(s, w, min, linesAt(min)).map((l)=>cut(l, w, min)),
        size: min
    };
}
export const lines = (cx, cy, ls, size, attrs = {})=>ls.map((l, i)=>txt(cx, cy + size * 0.36 + (i - (ls.length - 1) / 2) * size * 1.1, l, size, attrs)).join('');
function balanced(s, ls, w, size) {
    const chars = [
        ...s.trim()
    ];
    if (ls.length < 2 || / /.test(s.trim()) || !/[⺀-￿]/.test(s)) return ls;
    const per = Math.ceil(chars.length / ls.length);
    const out = [];
    for(let i = 0; i < chars.length; i += per)out.push(chars.slice(i, i + per).join(''));
    for(let i = 1; i < out.length; i++)while(/^[》」』）)、，。！？：；”’]/.test(out[i]))out[i - 1] += out[i][0], out[i] = out[i].slice(1);
    return out.length === ls.length && out.every((l)=>l && textWidth(l) * size <= w + 0.5) ? out : ls;
}
