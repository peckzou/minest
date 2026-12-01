import { resolveDressing, resolveShape } from './index.js';
export function createStagedResolver(terrain, opts = {}) {
    let shape = null;
    let version = 0;
    let dressed = 0;
    let previewed = null;
    return {
        update (world) {
            if (shape && shape.world === world) return shape;
            let next;
            if (previewed && previewed !== shape && sameWorld(previewed.world, world)) {
                next = previewed;
                next.world = world;
            } else next = resolveShape(world, terrain, opts);
            previewed = null;
            if (shape) keepUnchanged(shape, next);
            shape = next;
            version++;
            return shape;
        },
        poll () {
            if (!shape || dressed === version) return null;
            const target = shape;
            const v = version;
            const dressing = resolveDressing(target, opts);
            if (v !== version) return null;
            dressed = v;
            return {
                shape: target,
                dressing
            };
        },
        preview (world) {
            return previewed = resolveShape(world, terrain, opts);
        },
        get shape () {
            return shape;
        }
    };
}
export function sameWorld(a, b) {
    if (a === b) return true;
    if (a.seed !== b.seed || a.nextSeq !== b.nextSeq) return false;
    if (a.blocks.size !== b.blocks.size || a.floors.size !== b.floors.size || a.edges.size !== b.edges.size) return false;
    for (const [c, x] of a.blocks){
        const y = b.blocks.get(c);
        if (!y || y.kind !== x.kind || y.color !== x.color || y.rot !== x.rot || y.seq !== x.seq || (y.style ?? 0) !== (x.style ?? 0) || (y.ruin ?? 0) !== (x.ruin ?? 0)) return false;
    }
    for (const [c, k] of a.floors)if (b.floors.get(c) !== k) return false;
    for (const [e, k] of a.edges)if (b.edges.get(e) !== k) return false;
    const ta = a.terrainEdits, tb = b.terrainEdits;
    if (ta !== tb) {
        if ((ta?.size ?? 0) !== (tb?.size ?? 0)) return false;
        if (ta && tb) {
            for (const [c, h] of ta)if (tb.get(c) !== h) return false;
        }
    }
    return true;
}
function keepUnchanged(prev, next) {
    const map = next.structures;
    for (const [id, s] of map){
        const old = prev.structures.get(id);
        if (old && old !== s && old.hash === s.hash) map.set(id, old);
    }
}
export function diffShapes(prev, next) {
    const added = [];
    const changed = [];
    const removed = [];
    for (const [id, s] of next.structures){
        const old = prev?.structures.get(id);
        if (!old) added.push(id);
        else if (old.hash !== s.hash) changed.push(id);
    }
    if (prev) {
        for (const id of prev.structures.keys())if (!next.structures.has(id)) removed.push(id);
    }
    const asc = (a, b)=>a - b;
    return {
        added: added.sort(asc),
        changed: changed.sort(asc),
        removed: removed.sort(asc)
    };
}
