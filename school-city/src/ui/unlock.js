import { CELL_H, keyX, keyY, keyZ } from '../core/grid.js';
import { collectable, dressingFacts, madeByEdit, madeInDressing, readRecord, writeRecord } from '../guide/collection.js';
import { t } from '../i18n/index.js';
import { EDGE_ID_BASE, FLOOR_ID_BASE } from '../resolve/plan.js';
import { el } from './dom.js';
export const BUILT_KEY = 'lc:almanac.built';
export function createCollector(host) {
    const { storage } = host;
    const read = ()=>{
        try {
            return readRecord(storage?.getItem(BUILT_KEY));
        } catch  {
            return [];
        }
    };
    const built = new Set(read());
    let last = host.shape;
    let inHand = 0;
    let pending = null;
    let facts = null;
    const record = (made)=>{
        const fresh = made.filter((m)=>collectable(m.entry.id) && !built.has(m.entry.id));
        if (fresh.length === 0) return;
        for (const id of read())built.add(id);
        const news = fresh.filter((m)=>!built.has(m.entry.id));
        for (const m of news)built.add(m.entry.id);
        try {
            storage?.setItem(BUILT_KEY, writeRecord(built));
        } catch  {}
        if (news.length > 0) host.unlocked(news);
    };
    return {
        built,
        hand (edit) {
            inHand++;
            try {
                return edit();
            } finally{
                inHand--;
            }
        },
        changed (shape) {
            if (shape === last) return;
            const before = last;
            last = shape;
            if (!host.enabled || inHand === 0) {
                pending = null;
                return;
            }
            record(madeByEdit(before, shape).map((m)=>({
                    entry: m.entry,
                    structure: m.structure
                })));
            if (facts) pending = {
                shape,
                before: pending?.before ?? facts
            };
        },
        dressed (shape, dressing) {
            const now = dressingFacts(dressing);
            const was = pending;
            pending = null;
            facts = now;
            if (!host.enabled || !was || was.shape !== shape) return;
            record(madeInDressing(was.before, now).map((entry)=>({
                    entry,
                    structure: null
                })));
        },
        reset () {
            built.clear();
            try {
                storage?.removeItem(BUILT_KEY);
            } catch  {}
        }
    };
}
export function topOf(shape, id) {
    const s = shape.structures.get(id);
    if (!s || s.cells.length === 0) return null;
    let x = 0, z = 0, top = -Infinity, low = Infinity;
    for (const c of s.cells){
        x += keyX(c) + 0.5;
        z += keyZ(c) + 0.5;
        top = Math.max(top, keyY(c));
        low = Math.min(low, keyY(c));
    }
    const n = s.cells.length;
    const y = id >= FLOOR_ID_BASE && id < EDGE_ID_BASE ? low * CELL_H + 0.15 : (top + 1) * CELL_H;
    const columns = new Set(s.cells.map((c)=>keyX(c) + keyZ(c) * 256)).size;
    return {
        at: [
            x / n,
            y,
            z / n
        ],
        size: columns
    };
}
const NOTE_MS = 3400;
export function createUnlockNotes(view, open) {
    const layer = el('div', {
        class: 'lc-unlocks',
        attrs: {
            'data-ui': 'unlocks'
        }
    });
    const notes = [];
    const place = (n)=>{
        const [x, y] = view.worldToScreen(n.at);
        const w = n.node.offsetWidth, h = n.node.offsetHeight;
        const W = layer.clientWidth || window.innerWidth;
        const H = layer.clientHeight || window.innerHeight;
        const left = Math.min(Math.max(8, x - w / 2), Math.max(8, W - w - 8));
        const top = Math.min(Math.max(8, y - h - 74 - n.row * (h + 6)), Math.max(8, H - h - 8));
        n.node.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
    };
    const remove = (n)=>{
        n.node.remove();
        const i = notes.indexOf(n);
        if (i >= 0) notes.splice(i, 1);
    };
    return {
        el: layer,
        show (entry, at) {
            const node = el('button', {
                class: 'lc-unlock',
                attrs: {
                    type: 'button',
                    'data-ui': 'unlock',
                    'data-entry': entry.id,
                    'aria-label': t('New building unlocked: {name}. Open it in the almanac', {
                        name: t(entry.name)
                    })
                }
            }, [
                el('strong', {
                    text: t('New building unlocked!')
                }),
                el('span', {
                    text: t(entry.name)
                })
            ]);
            const n = {
                node,
                at,
                id: entry.id,
                row: notes.length
            };
            node.addEventListener('click', ()=>{
                remove(n);
                open(entry.id);
            });
            node.addEventListener('animationend', ()=>remove(n));
            window.setTimeout(()=>remove(n), NOTE_MS + 400);
            notes.push(n);
            layer.append(node);
            place(n);
        },
        frame () {
            for (const n of notes)place(n);
        },
        showing: ()=>notes.map((n)=>n.id)
    };
}
