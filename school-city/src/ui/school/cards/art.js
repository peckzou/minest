import { tr } from '../../../school/i18n-en.js';
import { FONT_ART, INK, PAPER } from './ink-art.js';
import { MOTIFS_MATH } from './motifs-math.js';
import { MOTIFS_SCI } from './motifs-sci.js';
import { MOTIFS_WORDS } from './motifs-words.js';
import { rnd, seedOf } from './smil.js';
import { getKind } from '../activities/registry.js';
import '../activities/index.js';
const MOTIFS = {
    ...MOTIFS_MATH,
    ...MOTIFS_SCI,
    ...MOTIFS_WORDS
};
export const ART_KINDS = Object.keys(MOTIFS);
export function artSpec(a) {
    if (a.kind === 'seq' && Array.isArray(a.stages) && a.stages.length) return a.stages[0];
    return a;
}
export function lighten(hex, k) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    const v = parseInt(m[1], 16);
    const ch = [
        v >> 16 & 255,
        v >> 8 & 255,
        v & 255
    ].map((c)=>Math.round(c + (255 - c) * k));
    return `#${ch.map((c)=>c.toString(16).padStart(2, '0')).join('')}`;
}
function fallback(x) {
    return {
        body: `<text x="80" y="74" text-anchor="middle" font-size="44">${x.skill.icon}</text>`,
        T: 4,
        poster: 1
    };
}
const KEEP = new Set([
    'kind',
    'mode',
    'glyph',
    'map',
    'shape',
    'id',
    'dir'
]);
function inLang(v, lang, key = '') {
    if (lang !== 'en' || KEEP.has(key)) return v;
    if (typeof v === 'string') return tr(v, 'en');
    if (Array.isArray(v)) return v.map((e)=>inLang(e, lang));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, e])=>[
            k,
            inLang(e, lang, k)
        ]));
    return v;
}
function specIn(spec, lang) {
    const pairs = spec.pairs;
    if (lang !== 'en' || spec.kind !== 'memory-flip' || !Array.isArray(pairs)) return inLang(spec, lang);
    const word = (s)=>typeof s === 'string' && /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/.test(s);
    const keep = (a, b)=>typeof a === 'string' && !word(b) ? tr(a, 'en') : a;
    return {
        ...inLang(spec, lang),
        pairs: pairs.map((pr)=>Array.isArray(pr) ? [
                keep(pr[0], pr[1]),
                keep(pr[1], pr[0])
            ] : pr)
    };
}
export function artOf(skill, color, lang) {
    const spec = artSpec(skill.activity);
    let sol = [];
    try {
        sol = getKind(spec.kind)?.solve(spec) ?? [];
    } catch  {
        sol = [];
    }
    const x = {
        c: color,
        tint: lighten(color, 0.72),
        rnd: rnd(seedOf(skill.id)),
        lang,
        skill,
        sol
    };
    let art;
    try {
        art = (MOTIFS[spec.kind] ?? fallback)(specIn(spec, lang), x);
    } catch  {
        art = fallback(x);
    }
    const id = `g${seedOf(skill.id).toString(36)}`;
    const bg = `<defs><radialGradient id="${id}" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${PAPER}"/><stop offset="1" stop-color="${lighten(color, 0.8)}"/></radialGradient></defs>` + `<rect width="160" height="120" fill="url(#${id})"/>` + `<g opacity=".13" fill="${INK}">${dots()}</g>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" class="lc-art-svg" font-family="${FONT_ART}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${bg}${art.body}</svg>`;
    return {
        ...art,
        svg
    };
}
let DOTS = '';
function dots() {
    if (DOTS) return DOTS;
    const out = [];
    for(let y = 10; y < 120; y += 20)for(let x = 10; x < 160; x += 20)out.push(`<circle cx="${x}" cy="${y}" r=".9"/>`);
    return DOTS = out.join('');
}
const reduce = ()=>typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function artElement(skill, color, lang, cls = 'lc-art') {
    const a = artOf(skill, color, lang);
    const box = document.createElement('div');
    box.className = cls;
    box.innerHTML = a.svg;
    box.art = a;
    stillAt(box);
    return box;
}
function svgOf(box) {
    return box.querySelector('svg');
}
export function stillAt(box, t) {
    const s = svgOf(box);
    if (!s || typeof s.pauseAnimations !== 'function') return;
    s.pauseAnimations();
    s.setCurrentTime(t ?? box.art?.poster ?? 0);
    box.removeAttribute('data-live');
}
export function play(box) {
    const s = svgOf(box);
    if (!s || typeof s.unpauseAnimations !== 'function' || reduce()) return;
    s.setCurrentTime(0);
    s.unpauseAnimations();
    box.setAttribute('data-live', '');
}
