import { say, t } from '../i18n/index.js';
import { decodeTown, encodeTown, SAVE_KEY } from '../world/save.js';
export const ID_KEY = 'little-city.town.id';
export const PREVIOUS_KEY = 'little-city.town.previous';
const randomId = ()=>{
    try {
        return crypto.randomUUID();
    } catch  {
        return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    }
};
function townNumbered() {
    const [before, after] = t('Town {n}', {
        n: '\u0000'
    }).split('\u0000');
    const esc = (x = '')=>x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`^${esc(before)}(\\d+)${esc(after)}$`);
}
export function createKeeper(opts) {
    const now = opts.now ?? Date.now;
    const newId = opts.newId ?? randomId;
    const storage = opts.storage;
    const get = (k)=>{
        try {
            return storage?.getItem(k) ?? null;
        } catch  {
            return null;
        }
    };
    const set = (k, v)=>{
        try {
            if (!storage) return false;
            storage.setItem(k, v);
            return true;
        } catch  {
            return false;
        }
    };
    const cache = new Map();
    let pendingName = null;
    let pendingFrom = null;
    let troubled = false;
    const trouble = ()=>{
        if (troubled) return;
        troubled = true;
        try {
            opts.onTrouble?.();
        } catch  {}
    };
    const nextName = ()=>{
        let n = cache.size;
        const named = [
            /^Town (\d+)$/,
            townNumbered()
        ];
        for (const e of cache.values()){
            for (const re of named){
                const m = re.exec(e.name);
                if (m) n = Math.max(n, Number(m[1]));
            }
        }
        return t('Town {n}', {
            n: String(n + 1)
        });
    };
    const raw = get(SAVE_KEY);
    const decoded = raw ? decodeTown(raw) : null;
    const savedUnreadable = decoded !== null && !decoded.ok;
    let keepRaw = false;
    if (raw && decoded) {
        try {
            keepRaw = !decoded.ok || opts.worth(decoded.world);
        } catch  {
            keepRaw = true;
        }
    }
    let rawId = get(ID_KEY) || '';
    if (keepRaw && !rawId) {
        rawId = newId();
        set(ID_KEY, rawId);
    }
    const savedId = keepRaw ? rawId : null;
    let library = null;
    const ready = (async ()=>{
        try {
            library = await opts.library;
            for (const e of (await library.all()))if (e && typeof e.id === 'string' && typeof e.code === 'string') cache.set(e.id, e);
            if (keepRaw && raw) {
                const known = cache.get(rawId);
                if (!known) await putEntry({
                    id: rawId,
                    code: raw,
                    name: nextName(),
                    created: now(),
                    updated: now()
                });
                else if (known.code !== raw) await putEntry({
                    ...known,
                    code: raw,
                    updated: now()
                });
            }
            const prevText = get(PREVIOUS_KEY);
            if (prevText) {
                const prev = parsePrevious(prevText);
                if (prev && !cache.has(prev.id)) await putEntry({
                    id: prev.id,
                    code: prev.code,
                    name: nextName(),
                    created: now(),
                    updated: now()
                });
                if (get(PREVIOUS_KEY) === prevText) {
                    try {
                        storage?.removeItem(PREVIOUS_KEY);
                    } catch  {}
                }
            }
        } catch  {
            trouble();
        }
    })();
    async function putEntry(e) {
        cache.set(e.id, e);
        if (!library) throw new Error('no library');
        await library.put(e);
    }
    let chain = ready;
    const queue = (fn)=>{
        chain = chain.then(fn).catch(()=>trouble());
    };
    const writeSaved = (code, id)=>{
        const oldId = get(ID_KEY) || '';
        const oldCode = get(SAVE_KEY);
        if (oldCode && oldId && oldId !== (id ?? '') && oldCode !== code) set(PREVIOUS_KEY, JSON.stringify({
            id: oldId,
            code: oldCode
        }));
        const ok = set(SAVE_KEY, code);
        if (ok) set(ID_KEY, id ?? '');
        return ok;
    };
    const api = {
        ready,
        current: null,
        savedId,
        savedUnreadable,
        save (world) {
            let code;
            try {
                code = encodeTown(world);
            } catch  {
                return false;
            }
            let worth;
            try {
                worth = opts.worth(world);
            } catch  {
                worth = true;
            }
            if (api.current === null && worth) api.current = newId();
            const id = api.current;
            const ok = writeSaved(code, id);
            if (id !== null) {
                const name = pendingName;
                const from = pendingFrom;
                const at = now();
                queue(()=>{
                    const known = cache.get(id);
                    return putEntry(known ? {
                        ...known,
                        code,
                        updated: at
                    } : {
                        id,
                        code,
                        name: name ?? nextName(),
                        created: at,
                        updated: at,
                        ...from ? {
                            from
                        } : {}
                    });
                });
            }
            return ok;
        },
        detach () {
            api.current = null;
            pendingName = null;
            pendingFrom = null;
        },
        adopt (name, from) {
            pendingName = name;
            pendingFrom = from;
        },
        get from () {
            const id = api.current;
            return (id !== null ? cache.get(id)?.from : undefined) ?? pendingFrom;
        },
        suggestName (name) {
            pendingName = name;
            const id = api.current;
            if (id === null) return;
            queue(()=>{
                const known = cache.get(id);
                if (known && !known.named && known.name !== name) return putEntry({
                    ...known,
                    name
                });
            });
        },
        thumb (dataUrl) {
            const id = api.current;
            if (id === null) return;
            queue(()=>{
                const known = cache.get(id);
                if (known) return putEntry({
                    ...known,
                    thumb: dataUrl
                });
            });
        },
        async list () {
            await chain;
            return [
                ...cache.values()
            ].sort((a, b)=>b.updated - a.updated);
        },
        open (id) {
            const entry = cache.get(id);
            if (!entry) return {
                ok: false,
                reason: t('That town is not here any more.')
            };
            const result = decodeTown(entry.code);
            if (!result.ok) return {
                ok: false,
                reason: t('{reason} It is kept here; a newer Little City may open it.', {
                    reason: say(result.reason)
                })
            };
            api.current = id;
            pendingName = null;
            pendingFrom = null;
            writeSaved(entry.code, id);
            return {
                ok: true,
                world: result.world
            };
        },
        rename (id, name) {
            const clean = name.trim().slice(0, 60);
            if (!clean) return;
            queue(()=>{
                const known = cache.get(id);
                if (known) return putEntry({
                    ...known,
                    name: clean,
                    named: true
                });
            });
        },
        async remove (id) {
            if (id === api.current) return false;
            await chain;
            if (!cache.has(id)) return false;
            cache.delete(id);
            try {
                await library?.remove(id);
                return true;
            } catch  {
                trouble();
                return false;
            }
        }
    };
    return api;
}
function parsePrevious(text) {
    try {
        const p = JSON.parse(text);
        return typeof p.id === 'string' && p.id && typeof p.code === 'string' && p.code ? {
            id: p.id,
            code: p.code
        } : null;
    } catch  {
        return null;
    }
}
