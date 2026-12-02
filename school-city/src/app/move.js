import { LANG_KEY, loadLanguage, pickLang, t } from '../i18n/index.js';
import { SAVE_KEY } from '../world/save.js';
import { browserLibrary } from './library.js';
import { ID_KEY, PREVIOUS_KEY } from './towns.js';
export const OLD_ORIGIN = 'https://yaoderek.github.io';
export async function readParcel(text) {
    const kind = text.slice(0, 2);
    const bytes = fromBase64Url(text.slice(2));
    let json;
    if (kind === 'z.') json = await new Response(new Blob([
        bytes
    ]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    else if (kind === 'j.') json = new TextDecoder().decode(bytes);
    else throw new Error('not a parcel');
    const p = JSON.parse(json);
    if (p?.v !== 1 || typeof p.local !== 'object' || !Array.isArray(p.towns)) throw new Error('not a parcel');
    return p;
}
function fromBase64Url(s) {
    const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(b.length);
    for(let i = 0; i < b.length; i++)out[i] = b.charCodeAt(i);
    return out;
}
const isEntry = (e)=>!!e && typeof e.id === 'string' && typeof e.code === 'string' && typeof e.name === 'string';
export async function moveIn(p, storage) {
    const { library } = await browserLibrary(storage);
    const have = new Map((await library.all()).filter(isEntry).map((e)=>[
            e.id,
            e
        ]));
    const codes = new Set([
        ...have.values()
    ].map((e)=>e.code));
    let moved = 0;
    const put = async (e)=>{
        await library.put(e);
        have.set(e.id, e);
        codes.add(e.code);
        moved++;
    };
    for (const town of p.towns){
        if (!isEntry(town) || codes.has(town.code)) continue;
        await put(have.has(town.id) ? {
            ...town,
            id: crypto.randomUUID(),
            name: t('{name} (from the old address)', {
                name: town.name
            }),
            named: true
        } : town);
    }
    const fileAside = async (code)=>{
        if (codes.has(code)) return;
        let n = have.size;
        for (const e of have.values()){
            const m = /^Town (\d+)$/.exec(e.name);
            if (m) n = Math.max(n, Number(m[1]));
        }
        const now = Date.now();
        await put({
            id: crypto.randomUUID(),
            code,
            name: `Town ${n + 1}`,
            created: now,
            updated: now
        });
    };
    const get = (k)=>storage?.getItem(k) ?? null;
    const set = (k, v)=>storage?.setItem(k, v);
    for (const [k, v] of Object.entries(p.local)){
        if (typeof v !== 'string' || k === SAVE_KEY || k === ID_KEY || k === PREVIOUS_KEY) continue;
        if (get(k) === null) set(k, v);
    }
    const saved = p.local[SAVE_KEY];
    if (saved) {
        if (get(SAVE_KEY) === null) {
            let id = p.local[ID_KEY];
            const known = id ? have.get(id) : undefined;
            if (known && known.code !== saved) id = crypto.randomUUID();
            set(SAVE_KEY, saved);
            if (id !== undefined) set(ID_KEY, id);
            moved++;
        } else if (get(SAVE_KEY) !== saved) await fileAside(saved);
    }
    const previous = p.local[PREVIOUS_KEY];
    if (previous) {
        if (get(PREVIOUS_KEY) === null) set(PREVIOUS_KEY, previous);
        else {
            try {
                const prev = JSON.parse(previous);
                if (typeof prev.code === 'string') await fileAside(prev.code);
            } catch  {}
        }
    }
    return moved;
}
function storage() {
    try {
        return window.localStorage;
    } catch  {
        return null;
    }
}
function enter(open) {
    const safe = /^(\?[^#]*)?(#.*)?$/.test(open) ? open : '';
    location.replace('/' + safe);
}
async function main() {
    await loadLanguage(pickLang({
        param: new URLSearchParams(location.search).get('lang'),
        chosen: storage()?.getItem(LANG_KEY),
        browser: navigator.languages ?? [
            navigator.language
        ]
    }));
    const say = document.getElementById('say');
    const fail = ()=>{
        if (!say) return;
        const [before = '', after = ''] = t('Your towns could not be moved here. They are safe at the old address: {link}.').split('{link}');
        say.textContent = before;
        const a = document.createElement('a');
        a.href = `${OLD_ORIGIN}/littlecity/?again`;
        a.textContent = t('try again');
        say.append(a, after);
    };
    if (location.search.includes('opener') && window.opener) {
        window.addEventListener('message', (e)=>{
            if (e.origin !== OLD_ORIGIN || e.data?.type !== 'lc-move') return;
            const parcel = e.data.parcel;
            moveIn(parcel, storage()).then(()=>{
                window.opener?.postMessage({
                    type: 'lc-move-done'
                }, OLD_ORIGIN);
                window.close();
                setTimeout(()=>enter(parcel.open), 300);
            }).catch(fail);
        });
        window.opener.postMessage({
            type: 'lc-move-ready'
        }, OLD_ORIGIN);
        return;
    }
    const text = location.hash.slice(1);
    if (!text) return enter('');
    history.replaceState(null, '', location.pathname);
    try {
        const parcel = await readParcel(text);
        await moveIn(parcel, storage());
        if (parcel.print) location.replace(`${OLD_ORIGIN}/littlecity/?moved=${encodeURIComponent(parcel.print)}&open=${encodeURIComponent(parcel.open)}`);
        else enter(parcel.open);
    } catch  {
        fail();
    }
}
if (typeof document !== 'undefined' && document.getElementById('say')) void main();
