import { CELL_H, columnIndex, keyX, keyY, keyZ, SEA_Y, unedge, SIZE_X } from '../core/grid.js';
import { resolveDressing, resolveShape } from '../resolve/index.js';
import { TerrainBuilder, TownBuilder } from '../scenario/index.js';
import { flatTerrain } from '../scenario/index.js';
import { islandOf } from '../terrain/land.js';
import { applyEdit, canApply, emptyWorld } from '../world/world.js';
import { contentsOf, holds } from './proof.js';
const first = (pick)=>(pieces)=>[
            ...pieces.filter(pick),
            ...pieces.filter((p)=>!pick(p))
        ];
const isBlock = (p)=>p.edit.type === 'placeBlock';
const HAND = {
    schoolhouse: first((p)=>p.edit.type === 'placeEdge'),
    'street-lamps': first(isBlock),
    'country-lane': first(isBlock),
    churchyard: first(isBlock),
    'dug-river': (pieces)=>{
        const land = pieces.filter((p)=>p.edit.type === 'land').sort((a, b)=>b.col[1] - a.col[1] || a.col[0] - b.col[0]);
        const house = pieces.filter((p)=>p.edit.type === 'placeBlock' && p.edit.kind === 'house');
        const rest = pieces.filter((p)=>!land.includes(p) && !house.includes(p));
        return [
            ...land,
            ...house,
            ...rest
        ];
    }
};
const PRESET = {
    'dug-river': (p)=>p.edit.type === 'land' && p.col[1] >= 14
};
export const HAND_ORDERED = [
    ...new Set([
        ...Object.keys(HAND),
        ...Object.keys(PRESET)
    ])
];
export const MAX_TAPS = 24;
export function recipeTerrain(entry) {
    if (!entry.ground) return flatTerrain(entry.seed);
    const t = new TerrainBuilder(entry.seed);
    entry.ground(t);
    return t.build();
}
export function recordRecipe(entry, terrain = recipeTerrain(entry)) {
    const edits = [];
    let group = 0;
    class Recorder extends TownBuilder {
        edit(e, what) {
            super.edit(e, what);
            if (e.type === 'placeBlock' && e.color === 'auto') edits.push({
                edit: {
                    ...e,
                    color: this.world.blocks.get(e.cell).color
                },
                group
            });
            else if (e.type === 'land') {
                for (const c of e.up)edits.push({
                    edit: {
                        type: 'land',
                        up: [
                            c
                        ],
                        down: []
                    },
                    group
                });
                for (const c of e.down)edits.push({
                    edit: {
                        type: 'land',
                        up: [],
                        down: [
                            c
                        ]
                    },
                    group
                });
            } else edits.push({
                edit: e,
                group
            });
            return this;
        }
    }
    const rec = new Recorder(emptyWorld(entry.seed), terrain, `guide.${entry.id}`);
    let depth = 0;
    const b = new Proxy(rec, {
        get (target, prop, receiver) {
            const v = Reflect.get(target, prop, receiver);
            if (typeof v !== 'function' || prop === 'constructor') return v;
            return function(...args) {
                if (depth === 0) group++;
                depth++;
                try {
                    return v.apply(receiver, args);
                } finally{
                    depth--;
                }
            };
        }
    });
    entry.build(b);
    return {
        edits,
        world: rec.world
    };
}
export function piecesOf(edits, final, terrain) {
    const island = islandOf(final, terrain);
    const ground = (x, z)=>island.height[columnIndex(x, z)] ?? 0;
    return edits.map(({ edit: e, group }, index)=>{
        if (e.type === 'land') {
            const c = e.up[0] ?? e.down[0];
            const x = c % SIZE_X, z = Math.floor(c / SIZE_X);
            const h = ground(x, z);
            return {
                edit: e,
                group,
                index,
                level: -1,
                cover: 0,
                col: [
                    x,
                    z
                ],
                at: [
                    x + 0.5,
                    h > 0 ? h * CELL_H : SEA_Y,
                    z + 0.5
                ]
            };
        }
        if (e.type === 'placeEdge') {
            const { cell, side } = unedge(e.edge);
            const x = keyX(cell), z = keyZ(cell), y = keyY(cell);
            return {
                edit: e,
                group,
                index,
                level: y - ground(x, z),
                cover: 1,
                col: [
                    x,
                    z
                ],
                at: [
                    x + (side === 'E' ? 1 : 0.5),
                    y * CELL_H + 0.3,
                    z + (side === 'S' ? 1 : 0.5)
                ]
            };
        }
        const cell = 'cell' in e ? e.cell : 0;
        const x = keyX(cell), z = keyZ(cell), y = keyY(cell);
        const floor = e.type === 'placeFloor';
        return {
            edit: e,
            group,
            index,
            level: y - ground(x, z),
            cover: floor ? 0 : 1,
            col: [
                x,
                z
            ],
            at: [
                x + 0.5,
                floor ? y * CELL_H + 0.03 : (y + 1) * CELL_H,
                z + 0.5
            ]
        };
    });
}
export function readingOrder(pieces) {
    const byKey = [
        ...pieces
    ].sort((a, b)=>a.level - b.level || a.cover - b.cover || a.group - b.group || a.index - b.index);
    const out = [];
    for(let i = 0; i < byKey.length;){
        let j = i;
        const p = byKey[i];
        while(j < byKey.length && byKey[j].level === p.level && byKey[j].cover === p.cover && byKey[j].group === p.group)j++;
        out.push(...walk(byKey.slice(i, j)));
        i = j;
    }
    return out;
}
function walk(run) {
    if (run.length <= 2) return run;
    const left = [
        ...run
    ];
    const out = [
        left.shift()
    ];
    while(left.length){
        const [x, , z] = out[out.length - 1].at;
        let best = 0, bestD = Infinity;
        for(let i = 0; i < left.length; i++){
            const d = Math.hypot(left[i].at[0] - x, left[i].at[2] - z);
            if (d < bestD - 1e-6) {
                bestD = d;
                best = i;
            }
        }
        out.push(left.splice(best, 1)[0]);
    }
    return out;
}
export function play(world, terrain, edits, final) {
    let w = world;
    for (const e of edits){
        const v = canApply(w, terrain, e);
        if (!v.ok) throw new Error(`clip step ${e.type}: ${v.reason}`);
        w = applyEdit(w, terrain, e);
        if (e.type === 'placeBlock') {
            const seq = final.blocks.get(e.cell)?.seq;
            if (seq !== undefined) {
                const blocks = new Map(w.blocks);
                blocks.set(e.cell, {
                    ...blocks.get(e.cell),
                    seq
                });
                w = {
                    ...w,
                    blocks
                };
            }
        }
    }
    return w.nextSeq === final.nextSeq ? w : {
        ...w,
        nextSeq: final.nextSeq
    };
}
export function proven(entry, world, terrain) {
    const shape = resolveShape(world, terrain);
    const dressed = !('role' in entry.proof) && !('autoKinds' in entry.proof);
    return holds(entry.proof, contentsOf(shape, dressed ? resolveDressing(shape) : null)) === true;
}
function outside(entry, pieces) {
    const groups = new Set();
    if (!entry.frame) return groups;
    const [x0, z0, x1, z1] = entry.frame;
    for (const p of pieces){
        const [x, z] = p.col;
        if (x < x0 || x > x1 || z < z0 || z > z1) groups.add(p.group);
    }
    return groups;
}
export function clipPlan(entry) {
    const terrain = recipeTerrain(entry);
    const { edits, world: final } = recordRecipe(entry, terrain);
    const pieces = piecesOf(edits, final, terrain);
    const preset = PRESET[entry.id] ?? (()=>false);
    let out = outside(entry, pieces);
    const before = (p)=>out.has(p.group) || preset(p);
    let setting = play(emptyWorld(entry.seed), terrain, pieces.filter(before).map((p)=>p.edit), final);
    if (out.size > 0 && proven(entry, setting, terrain)) {
        out = new Set();
        setting = play(emptyWorld(entry.seed), terrain, pieces.filter(before).map((p)=>p.edit), final);
    }
    const shown = pieces.filter((p)=>!before(p));
    let order = HAND[entry.id]?.(readingOrder(shown)) ?? readingOrder(shown);
    let formed = formedAt(entry, prefixWorlds(setting, terrain, order, final), terrain);
    const starts = (i)=>!order.slice(0, i).some((p)=>p.group === order[i].group);
    if (formed < order.length - 1 && starts(formed)) {
        const k = kindOf(order[formed]);
        const later = order.slice(formed + 1).filter((p)=>kindOf(p) !== k);
        if (later.length) {
            const tried = [
                ...order.slice(0, formed),
                ...later,
                ...order.slice(formed).filter((p)=>!later.includes(p))
            ];
            try {
                const f2 = formedAt(entry, prefixWorlds(setting, terrain, tried, final), terrain);
                if (f2 > formed) {
                    order = tried;
                    formed = f2;
                }
            } catch  {}
        }
    }
    const steps = tapsOf(order, formed);
    const formedStep = steps.findIndex((t)=>t.last >= formed);
    return {
        terrain,
        setting,
        steps: steps.map((t)=>t.step),
        formed: formedStep,
        final
    };
}
const kindOf = (p)=>p.edit.type === 'placeBlock' ? p.edit.kind : p.edit.type === 'placeFloor' ? p.edit.floor : p.edit.type === 'placeEdge' ? p.edit.kind : p.edit.type;
function tapsOf(order, formed) {
    for(let per = Math.max(1, Math.ceil(order.length / MAX_TAPS));; per++){
        const taps = [];
        for(let i = 0; i < order.length;){
            const head = order[i];
            let j = i + 1;
            while(j < order.length && j - i < per && j - 1 !== formed && kindOf(order[j]) === kindOf(head) && order[j].level === head.level)j++;
            taps.push({
                step: {
                    edits: order.slice(i, j).map((p)=>p.edit),
                    at: head.at
                },
                last: j - 1
            });
            i = j;
        }
        if (taps.length <= MAX_TAPS || per >= order.length) return taps;
    }
}
function prefixWorlds(setting, terrain, order, final) {
    const worlds = [];
    let w = setting;
    for (const p of order){
        w = play(w, terrain, [
            p.edit
        ], final);
        worlds.push(w);
    }
    return worlds;
}
function formedAt(entry, worlds, terrain) {
    let i = worlds.length - 1;
    if (i < 0) return 0;
    while(i > 0 && proven(entry, worlds[i - 1], terrain))i--;
    return i;
}
