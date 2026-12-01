export function memoryLibrary(initial = []) {
    const rows = new Map(initial.map((e)=>[
            e.id,
            {
                ...e
            }
        ]));
    return {
        all: async ()=>[
                ...rows.values()
            ].map((e)=>({
                    ...e
                })),
        put: async (e)=>void rows.set(e.id, {
                ...e
            }),
        remove: async (id)=>void rows.delete(id)
    };
}
const DB_NAME = 'little-city';
const DB_STORE = 'towns';
export const FALLBACK_KEY = 'little-city.towns.v1';
function request(r) {
    return new Promise((resolve, reject)=>{
        r.onsuccess = ()=>resolve(r.result);
        r.onerror = ()=>reject(r.error);
    });
}
function openDb() {
    return new Promise((resolve, reject)=>{
        const r = indexedDB.open(DB_NAME, 1);
        r.onupgradeneeded = ()=>{
            if (!r.result.objectStoreNames.contains(DB_STORE)) r.result.createObjectStore(DB_STORE, {
                keyPath: 'id'
            });
        };
        r.onsuccess = ()=>resolve(r.result);
        r.onerror = ()=>reject(r.error);
        r.onblocked = ()=>reject(new Error('blocked'));
    });
}
function indexedDbLibrary(db) {
    const store = (mode)=>db.transaction(DB_STORE, mode).objectStore(DB_STORE);
    const done = (s)=>new Promise((resolve, reject)=>{
            s.transaction.oncomplete = ()=>resolve();
            s.transaction.onerror = ()=>reject(s.transaction.error);
            s.transaction.onabort = ()=>reject(s.transaction.error);
        });
    return {
        all: ()=>request(store('readonly').getAll()),
        put (e) {
            const s = store('readwrite');
            s.put(e);
            return done(s);
        },
        remove (id) {
            const s = store('readwrite');
            s.delete(id);
            return done(s);
        }
    };
}
export function storageLibrary(storage) {
    const read = ()=>{
        const parsed = JSON.parse(storage.getItem(FALLBACK_KEY) ?? '[]');
        return Array.isArray(parsed) ? parsed : [];
    };
    const write = (rows)=>storage.setItem(FALLBACK_KEY, JSON.stringify(rows));
    return {
        all: async ()=>read(),
        async put (e) {
            write([
                ...read().filter((r)=>r.id !== e.id),
                e
            ]);
        },
        async remove (id) {
            write(read().filter((r)=>r.id !== id));
        }
    };
}
export async function browserLibrary(storage) {
    try {
        if (typeof indexedDB !== 'undefined') return {
            library: indexedDbLibrary(await openDb()),
            lasting: true
        };
    } catch  {}
    if (storage) {
        try {
            const library = storageLibrary(storage);
            await library.all();
            return {
                library,
                lasting: true
            };
        } catch  {}
    }
    return {
        library: memoryLibrary(),
        lasting: false
    };
}
