import { columnIndex, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_Y, unedge } from '../core/grid.js';
import { ENTRIES, guideScenario } from '../guide/entries.js';
import { buildScenario } from '../scenario/index.js';
import { applyEdit, canApply } from '../world/world.js';
const MOST_PIECES = 140, MOST_SPAN = 12;
const recipes = new Map();
function recipeOf(entry) {
    const known = recipes.get(entry.id);
    if (known !== undefined) return known;
    let out = null;
    if (!entry.ground && 'role' in entry.proof && !entry.frame) {
        const { world } = buildScenario(guideScenario(entry));
        const cells = [
            ...world.blocks.keys(),
            ...world.floors.keys(),
            ...[
                ...world.edges.keys()
            ].map((e)=>unedge(e).cell)
        ];
        const xs = cells.map(keyX), zs = cells.map(keyZ);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        if (cells.length <= MOST_PIECES && x1 - x0 < MOST_SPAN && z1 - z0 < MOST_SPAN) out = {
            world,
            x0,
            z0,
            w: x1 - x0 + 1,
            d: z1 - z0 + 1
        };
    }
    recipes.set(entry.id, out);
    return out;
}
export const blueprints = ()=>ENTRIES.filter((e)=>e.proof !== undefined && recipeOf(e) !== null);
export function layBlueprint(id, world, terrain, x, z) {
    const entry = ENTRIES.find((e)=>e.id === id), r = entry ? recipeOf(entry) : null;
    if (!r) return {
        ok: false,
        why: 'outside'
    };
    const dx = x - Math.floor(r.w / 2) - r.x0, dz = z - Math.floor(r.d / 2) - r.z0;
    const ground = inColumnBounds(x, z) ? terrain.height[columnIndex(x, z)] : 0;
    if (ground < 1) return {
        ok: false,
        why: 'level'
    };
    const dy = ground - 1;
    const to = (c)=>{
        const nx = keyX(c) + dx, ny = keyY(c) + dy, nz = keyZ(c) + dz;
        return inColumnBounds(nx, nz) && ny < SIZE_Y ? key(nx, ny, nz) : NO_CELL;
    };
    const edits = [];
    const clear = new Set();
    const used = [
        ...r.world.blocks.keys(),
        ...r.world.floors.keys()
    ];
    for (const c of used){
        const n = to(c);
        if (n === NO_CELL) return {
            ok: false,
            why: 'outside'
        };
        if (terrain.height[columnIndex(keyX(n), keyZ(n))] !== ground) return {
            ok: false,
            why: 'level'
        };
        const there = world.blocks.get(n);
        if (there?.kind === 'tree') clear.add(n);
        else if (there) return {
            ok: false,
            why: 'taken'
        };
    }
    for (const c of clear)edits.push({
        type: 'eraseBlock',
        cell: c
    });
    for (const [c, floor] of r.world.floors)if (world.floors.get(to(c)) !== floor) edits.push({
        type: 'placeFloor',
        cell: to(c),
        floor
    });
    for (const [c, b] of [
        ...r.world.blocks
    ].sort((p, q)=>keyY(p[0]) - keyY(q[0]) || p[1].seq - q[1].seq)){
        edits.push({
            type: 'placeBlock',
            cell: to(c),
            kind: b.kind,
            color: b.color,
            from: null,
            ...b.rot ? {
                rot: b.rot
            } : {},
            ...b.style ? {
                style: b.style
            } : {}
        });
    }
    for (const [e, kind] of r.world.edges){
        const { cell, side } = unedge(e);
        const n = to(cell);
        const at = n === NO_CELL ? NO_CELL : edgeOf(n, side === 'E' ? 1 : 2);
        if (at === NO_CELL) return {
            ok: false,
            why: 'outside'
        };
        edits.push({
            type: 'placeEdge',
            edge: at,
            kind
        });
    }
    let w = world;
    for (const e of edits){
        if (!canApply(w, terrain, e).ok) return {
            ok: false,
            why: 'taken'
        };
        w = applyEdit(w, terrain, e);
    }
    return {
        ok: true,
        edits
    };
}
