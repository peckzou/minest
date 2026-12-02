import { above, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { gardens } from '../../resolve/facts/gardens.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { waterfront } from '../../resolve/facts/waterfront.fact.js';
import { frontDoor, homes, navOf } from './people.lib.js';
import { sights } from '../../minest/decor.js';
const SQUARE_MAX = 14;
const GARDEN_MAX = 4;
const VIEWPOINTS = 4;
const DOCK_SPOTS = 3;
const VIEW_LEVEL = 3;
function standAt(nav, cell) {
    if (nav.nodeAt.has(cell)) return cell;
    const up = above(cell);
    return up !== NO_CELL && nav.nodeAt.has(up) ? up : NO_CELL;
}
export function viewpoints(ctx, nav) {
    const found = [];
    const { kinds, terrain } = ctx.facts;
    const air = (c)=>!kinds.has(c) && keyY(c) >= terrain.height[columnIndex(keyX(c), keyZ(c))];
    for (const n of nav.nodes){
        const y = keyY(n.cell);
        if (y < VIEW_LEVEL || n.rot !== undefined || n.passage !== undefined) continue;
        for(let d = 0; d < 4; d = d + 1){
            const out = neighbor(n.cell, d);
            if (out === NO_CELL || !air(out) || !air(out - (1 << 16)) || nav.nodeAt.has(out - (1 << 16))) continue;
            const far = neighbor(out, d);
            const sea = terrain.height[columnIndex(keyX(out), keyZ(out))] === 0 || far !== NO_CELL && terrain.height[columnIndex(keyX(far), keyZ(far))] === 0;
            found.push({
                cell: n.cell,
                dir: d,
                score: y * 100 + (sea ? 60 : 0) + hash(ctx.seed, 'view', n.cell) % 50
            });
            break;
        }
    }
    const picked = [];
    for (const v of found.sort((a, b)=>b.score - a.score || a.cell - b.cell)){
        if (picked.length >= VIEWPOINTS) break;
        if (picked.some((p)=>Math.abs(keyX(p.cell) - keyX(v.cell)) + Math.abs(keyZ(p.cell) - keyZ(v.cell)) < 3)) continue;
        picked.push({
            cell: v.cell,
            dir: v.dir
        });
    }
    return picked;
}
const found = new WeakMap();
export function findHaunts(ctx) {
    const nav = navOf(ctx);
    if (!nav) return [];
    let list = found.get(nav);
    if (!list) found.set(nav, list = computeHaunts(ctx, nav));
    return list;
}
function computeHaunts(ctx, nav) {
    const { facts, plan, seed } = ctx;
    const out = [];
    const add = (cell, key, data)=>{
        if (cell !== NO_CELL && nav.nodeAt.has(cell)) out.push({
            anchor: cell,
            key,
            data
        });
    };
    const spread = (cells, what, max, every)=>{
        const free = cells.filter((c)=>nav.nodeAt.has(c) && !facts.kinds.has(c) && !nav.nodes[nav.nodeAt.get(c)].clutter);
        return free.map((c)=>({
                c,
                r: hash(seed, what, c)
            })).sort((a, b)=>a.r - b.r || a.c - b.c).slice(0, Math.min(max, Math.ceil(free.length / every))).map((e)=>e.c);
    };
    for (const p of plazas(facts).list){
        const cells = spread(p.cells, 'square', SQUARE_MAX, p.area <= 6 ? 1 : 3);
        for (const c of cells)add(c, 'square', {
            type: 'haunt-square',
            structure: p.id
        });
    }
    for (const g of gardens(facts).list){
        for (const c of spread(g.cells, 'garden', GARDEN_MAX, g.area <= 4 ? 1 : 2))add(c, 'garden', {
            type: 'haunt-garden',
            structure: g.id
        });
    }
    for (const s of homes(ctx)){
        const door = frontDoor(nav, s.id);
        if (!door) continue;
        const cell = nav.nodes[door.node].cell;
        const role = plan.roles.get(s.id)?.role;
        const dir = door.dir !== undefined ? opposite(door.dir) : undefined;
        if (role === 'shop' || role === 'inn') add(cell, `shop${s.id}`, {
            type: 'haunt-shop',
            structure: s.id,
            ...dir !== undefined ? {
                dir
            } : {}
        });
        add(cell, `visit${s.id}`, {
            type: 'haunt-visit',
            structure: s.id,
            ...dir !== undefined ? {
                dir
            } : {}
        });
    }
    for (const s of facts.structures.values()){
        if (s.kind !== 'stall' && s.kind !== 'fountain') continue;
        const cell = s.cells[0];
        if (s.kind === 'stall') {
            const tags = plan.tags.get(s.id);
            const front = [
                'front:n',
                'front:e',
                'front:s',
                'front:w'
            ].findIndex((t)=>tags?.has(t));
            if (front >= 0) add(neighbor(cell, front), `stall${s.id}`, {
                type: 'haunt-shop',
                structure: s.id,
                dir: opposite(front)
            });
            continue;
        }
        const sides = [
            0,
            1,
            2,
            3
        ].filter((d)=>neighbor(cell, d) !== NO_CELL && nav.nodeAt.has(neighbor(cell, d))).sort((a, b)=>hash(seed, 'fountain', cell, a) - hash(seed, 'fountain', cell, b)).slice(0, 2);
        for (const d of sides)add(neighbor(cell, d), `fountain${s.id}.${d}`, {
            type: 'haunt-fountain',
            structure: s.id,
            dir: opposite(d)
        });
    }
    const seats = [
        ...socketsOfType(facts, 'seat'),
        ...(ctx.dressing?.sockets ?? []).filter((s)=>s.type === 'seat')
    ];
    const propType = new Map((ctx.dressing?.props ?? []).map((p)=>[
            p.id,
            p.type
        ]));
    for (const s of seats){
        const owner = s.owner !== undefined ? propType.get(s.owner) ?? '' : '';
        const cafe = /table|cafe|café/.test(owner);
        let cell = standAt(nav, s.cell);
        if (cell === NO_CELL && s.dir !== undefined) cell = standAt(nav, neighbor(s.cell, s.dir));
        add(cell, `seat:${s.id}`, {
            type: cafe ? 'haunt-cafe' : 'haunt-bench',
            seat: s.id,
            ...s.dir !== undefined ? {
                dir: s.dir
            } : {},
            ...s.structure !== undefined ? {
                structure: s.structure
            } : {}
        });
    }
    const wet = new Set();
    for (const s of [
        ...socketsOfType(facts, 'fishing-spot'),
        ...socketsOfType(facts, 'pier-end')
    ]){
        const cell = standAt(nav, s.cell);
        if (cell === NO_CELL || wet.has(cell)) continue;
        wet.add(cell);
        add(cell, 'pier', {
            type: 'haunt-pier',
            ...s.dir !== undefined ? {
                dir: s.dir
            } : {},
            ...s.structure !== undefined ? {
                structure: s.structure
            } : {}
        });
    }
    const shore = waterfront(facts);
    const perDock = new Map();
    const outer = shore.cells.filter((c)=>shore.sides.get(c).length >= 2).sort((a, b)=>shore.sides.get(b).length - shore.sides.get(a).length || hash(seed, 'dock', a) - hash(seed, 'dock', b) || a - b);
    for (const cell of outer){
        const sides = shore.sides.get(cell);
        const dock = facts.structureAt.get(cell - (1 << 16));
        if (dock === undefined || facts.kinds.get(cell - (1 << 16)) !== 'dock' || wet.has(cell)) continue;
        if ((perDock.get(dock) ?? 0) >= DOCK_SPOTS) continue;
        perDock.set(dock, (perDock.get(dock) ?? 0) + 1);
        wet.add(cell);
        const out = sides.find((d)=>!sides.includes(opposite(d))) ?? sides[hash(seed, 'pier', cell) % sides.length];
        add(cell, 'dock', {
            type: 'haunt-pier',
            dir: out,
            structure: dock
        });
    }
    const views = viewpoints(ctx, nav);
    for (const v of views)add(v.cell, 'view', {
        type: 'haunt-viewpoint',
        dir: v.dir
    });
    const air = (c)=>c !== NO_CELL && !facts.kinds.has(c) && keyY(c) >= facts.terrain.height[columnIndex(keyX(c), keyZ(c))];
    for (const s of [
        ...facts.structures.values()
    ].filter((k)=>k.kind === 'arch').sort((a, b)=>a.id - b.id)){
        if (plan.tags.get(s.id)?.has('deck:covered')) continue;
        const decks = s.cells.map((c)=>above(c)).filter((c)=>c !== NO_CELL && nav.nodeAt.has(c) && nav.nodes[nav.nodeAt.get(c)].passage === undefined && !views.some((v)=>v.cell === c));
        const spots = [];
        for (const c of decks){
            const dir = [
                0,
                1,
                2,
                3
            ].find((d)=>{
                const o = neighbor(c, d);
                return air(o) && air(o - (1 << 16)) && air(o - (2 << 16)) && !nav.nodeAt.has(o - (1 << 16));
            });
            if (dir !== undefined) spots.push({
                cell: c,
                dir
            });
        }
        const mid = spots[Math.floor(spots.length / 2)];
        if (mid) add(mid.cell, `bridge${s.id}`, {
            type: 'haunt-viewpoint',
            dir: mid.dir,
            structure: s.id
        });
    }
    for (const [i, v] of sights.entries())add(v.cell, `sight${i}`, {
        type: 'haunt-viewpoint',
        dir: v.dir
    });
    return out;
}
export default defineRule({
    id: 'L22.day-plans',
    part: 'life',
    tier: 1,
    priority: 780,
    about: 'Reads: the walking graph, plazas, gardens, roles (shop, inn), stalls, fountains, seat, fishing-spot and pier-end sockets, front doors. ' + 'Emits: haunt-* sockets, one per place a resident may go and linger.',
    find: findHaunts,
    apply (c, out) {
        const d = c.data;
        out.socket({
            type: d.type,
            cell: c.anchor,
            ...d.dir !== undefined ? {
                dir: d.dir
            } : {},
            ...d.structure !== undefined ? {
                structure: d.structure
            } : {},
            ...d.seat !== undefined ? {
                name: d.seat
            } : {}
        });
    }
});
