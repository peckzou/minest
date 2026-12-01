import { fill, phrased } from '../core/phrase.js';
export { fill, phrase } from '../core/phrase.js';
export const LANGS = [
    'en',
    'zh',
    'es',
    'fr',
    'pt',
    'ja',
    'ko',
    'de',
    'tr'
];
export const LANG_NAMES = {
    en: 'English',
    zh: '简体中文',
    es: 'Español',
    fr: 'Français',
    pt: 'Português',
    ja: '日本語',
    ko: '한국어',
    de: 'Deutsch',
    tr: 'Türkçe'
};
const LOCALE = {
    en: 'en',
    zh: 'zh-CN',
    es: 'es',
    fr: 'fr',
    pt: 'pt-BR',
    ja: 'ja',
    ko: 'ko',
    de: 'de',
    tr: 'tr'
};
export const LANG_KEY = 'little-city.lang';
let lang = 'en';
let table = {};
let rules = null;
const isLang = (s)=>!!s && LANGS.includes(s);
export function pickLang(opts) {
    if (isLang(opts.param)) return opts.param;
    if (isLang(opts.chosen)) return opts.chosen;
    for (const tag of opts.browser ?? []){
        const base = tag.toLowerCase().split(/[-_]/)[0];
        if (isLang(base)) return base;
    }
    const fromPath = pathLang(opts.path ?? '');
    return fromPath ?? 'en';
}
export function pathLang(path) {
    const first = path.split('/')[1] ?? '';
    return first !== 'en' && isLang(first) ? first : null;
}
export function langPath(l) {
    return l === 'en' ? '/' : `/${l}/`;
}
const tables = ({
  "./locales/de.json": () => import("./locales/de.json.js").then((m) => m["default"]),
  "./locales/es.json": () => import("./locales/es.json.js").then((m) => m["default"]),
  "./locales/fr.json": () => import("./locales/fr.json.js").then((m) => m["default"]),
  "./locales/ja.json": () => import("./locales/ja.json.js").then((m) => m["default"]),
  "./locales/ko.json": () => import("./locales/ko.json.js").then((m) => m["default"]),
  "./locales/pt.json": () => import("./locales/pt.json.js").then((m) => m["default"]),
  "./locales/tr.json": () => import("./locales/tr.json.js").then((m) => m["default"]),
  "./locales/zh.json": () => import("./locales/zh.json.js").then((m) => m["default"])
});
export async function loadLanguage(want) {
    if (want !== 'en') {
        try {
            const load = tables[`./locales/${want}.json`];
            if (load) table = await load();
            else want = 'en';
        } catch  {
            want = 'en';
            table = {};
        }
    }
    setLanguage(want, table);
    return want;
}
export function setLanguage(l, t = {}) {
    lang = l;
    table = l === 'en' ? {} : t;
    rules = null;
    if (typeof document !== 'undefined') document.documentElement.lang = l === 'zh' ? 'zh-Hans' : l;
}
export function currentLang() {
    return lang;
}
export function locale() {
    return LOCALE[lang];
}
function pluralRules() {
    return rules ??= new Intl.PluralRules(LOCALE[lang]);
}
export function num(n) {
    return n.toLocaleString(LOCALE[lang]);
}
export function t(line, vars) {
    if (typeof line === 'string') {
        const hit = table[line];
        return fill(typeof hit === 'string' ? hit : line, vars, num);
    }
    const n = Number(vars?.n ?? 0);
    const hit = table[line.other];
    if (hit && typeof hit === 'object') {
        const form = hit[pluralRules().select(n)] ?? hit.other;
        if (form) return fill(form, vars, num);
    }
    if (typeof hit === 'string') return fill(hit, vars, num);
    const en = new Intl.PluralRules('en').select(n) === 'one' && line.one ? line.one : line.other;
    return fill(en, vars, num);
}
let kindName = (k)=>k;
export function setKindNames(name) {
    kindName = name;
}
const escape = (s)=>s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patterns = new Map();
function pattern(line) {
    let p = patterns.get(line);
    if (!p) {
        const names = [];
        const src = line.split(/(\{\w+\})/).map((part)=>{
            const m = /^\{(\w+)\}$/.exec(part);
            if (!m) return escape(part);
            names.push(m[1]);
            return m[1] === 'reason' ? '(.+)' : '(.+?)';
        }).join('');
        p = {
            re: new RegExp(`^${src}$`, 's'),
            names
        };
        patterns.set(line, p);
    }
    return p;
}
const PIECE = new Set([
    'kind',
    'floor',
    'edge',
    'into'
]);
export function say(text) {
    if (lang === 'en' || !text) return text;
    const hit = table[text];
    if (typeof hit === 'string') return hit;
    for (const line of phrased()){
        const p = pattern(line);
        const m = p.re.exec(text);
        if (!m) continue;
        const vars = {};
        p.names.forEach((name, i)=>{
            const v = m[i + 1];
            vars[name] = name === 'reason' ? say(v) : PIECE.has(name) ? kindName(v) : v;
        });
        return t(line, vars);
    }
    return text;
}
