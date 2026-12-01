import { phrase } from '../core/phrase.js';
import { above, below, columnIndex, edgeCells, edgeOf, inBounds, inColumnBounds, keyX, keyY, keyZ, neighbor, NO_CELL, KEY_LEVEL_SHIFT, SIZE_Y } from '../core/grid.js';
import { AUTO_KINDS, EDGE_KINDS, FLOOR_KINDS, KINDS, PALETTE_SIZE, placedInfo } from '../core/kinds.js';
import { hash } from '../core/rand.js';
import { isHouseStyle } from '../style/houses.js';
import { isRuin } from './damage.js';
import { islandOf } from '../terrain/land.js';
import { canShapeLand, shapeLand } from './land.js';
export function emptyWorld(seed, terrainGen = 1) {
    const w = {
        version: 1,
        seed,
        nextSeq: 1,
        blocks: new Map(),
        floors: new Map(),
        edges: new Map()
    };
    return terrainGen === 2 ? {
        ...w,
        terrainGen
    } : w;
}
export function cellInGrid(cell) {
    return typeof cell === 'number' && Number.isInteger(cell) && cell >= 0 && cell < SIZE_Y << KEY_LEVEL_SHIFT && inBounds(keyX(cell), keyY(cell), keyZ(cell));
}
export function groundAt(t, x, z) {
    return inColumnBounds(x, z) ? t.height[columnIndex(x, z)] : 0;
}
export function insideTerrain(t, cell) {
    return keyY(cell) < t.height[columnIndex(keyX(cell), keyZ(cell))];
}
export function isSolid(w, t, cell) {
    if (cell === NO_CELL) return false;
    if (insideTerrain(t, cell)) return true;
    const b = w.blocks.get(cell);
    return b !== undefined && placedInfo(b.kind).solid;
}
export function onWalkableTop(w, t, cell) {
    const y = keyY(cell);
    const h = t.height[columnIndex(keyX(cell), keyZ(cell))];
    if (y < h) return false;
    if (y === h) return h > 0;
    return isSolid(w, t, below(cell));
}
export function isStandable(w, t, cell) {
    if (!onWalkableTop(w, t, cell)) return false;
    const b = w.blocks.get(cell);
    return b === undefined || !placedInfo(b.kind).solid;
}
export function edgeIsValid(w, t, edge) {
    const [a, b] = edgeCells(edge);
    if (a === NO_CELL || b === NO_CELL) return false;
    return isStandable(w, t, a) || isStandable(w, t, b);
}
function blockKeepsFloor(w, t, cell, kind) {
    if (kind === 'arch') return isSolid(w, t, below(cell));
    return kind !== 'auto' && KINDS[kind].keepsFloor;
}
export function stairsUpDirs(w, t, cell) {
    const out = [];
    for(let d = 0; d < 4; d = d + 1){
        const n = neighbor(cell, d);
        if (n === NO_CELL) continue;
        if (isSolid(w, t, n) && !isSolid(w, t, above(n))) out.push(d);
    }
    return out;
}
export function bareGroundColor(seed, cell, kind) {
    return placedInfo(kind).variedColor ? hash(seed, cell) % PALETTE_SIZE : 0;
}
function validColor(c) {
    return typeof c === 'number' && Number.isInteger(c) && c >= 0 && c < PALETTE_SIZE;
}
function validRot(r) {
    return r === 0 || r === 1 || r === 2 || r === 3;
}
const PLACED_KINDS = new Set([
    'auto',
    ...Object.keys(KINDS)
]);
function validPlacedKind(k) {
    return typeof k === 'string' && PLACED_KINDS.has(k);
}
function edgeInGrid(edge) {
    if (typeof edge !== 'number' || !Number.isInteger(edge) || edge < 0) return false;
    const [a, b] = edgeCells(edge);
    return cellInGrid(a) && b !== NO_CELL;
}
const CHANGEABLE = new Set([
    'auto',
    ...AUTO_KINDS
]);
const no = (line, vars)=>({
        ok: false,
        reason: vars ? phrase(line, vars) : line
    });
const yes = {
    ok: true
};
function canPlaceBlockKind(w, t, cell, kind) {
    const info = placedInfo(kind);
    const x = keyX(cell);
    const z = keyZ(cell);
    const y = keyY(cell);
    if (info.waterOnly && !(y === 0 && groundAt(t, x, z) === 0)) return no('a dock goes on open water, at sea level');
    const under = below(cell);
    const underBlock = under === NO_CELL ? undefined : w.blocks.get(under);
    const onWindmill = kind === 'windmill' && underBlock?.kind === 'windmill';
    if (underBlock && !placedInfo(underBlock.kind).solid && !onWindmill) {
        return no('nothing can be built on a {kind}', {
            kind: underBlock.kind
        });
    }
    if (info.needsWalkableTop && !onWindmill && !onWalkableTop(w, t, cell)) {
        return no('a {kind} needs firm ground or the top of a solid block', {
            kind
        });
    }
    return yes;
}
export function canApply(w, t, e) {
    try {
        return verdict(w, islandOf(w, t), e);
    } catch  {
        return no('that edit could not be read');
    }
}
function verdict(w, t, e) {
    if (!e || typeof e !== 'object') return no('that edit could not be read');
    switch(e.type){
        case 'placeBlock':
            {
                if (!cellInGrid(e.cell)) return no('outside the map');
                if (!validPlacedKind(e.kind)) return no('unknown piece');
                if (e.color !== 'auto' && !validColor(e.color)) return no('unknown colour');
                if (e.rot !== undefined && !validRot(e.rot)) return no('unknown rotation');
                if (e.style !== undefined && !isHouseStyle(e.style)) return no('unknown house style');
                if (insideTerrain(t, e.cell)) return no('inside the ground');
                if (w.blocks.has(e.cell)) return no('something is already there');
                return canPlaceBlockKind(w, t, e.cell, e.kind);
            }
        case 'placeFloor':
            {
                if (!cellInGrid(e.cell)) return no('outside the map');
                if (!FLOOR_KINDS.includes(e.floor)) return no('unknown floor');
                if (insideTerrain(t, e.cell)) return no('inside the ground');
                if (!onWalkableTop(w, t, e.cell)) {
                    const water = keyY(e.cell) === 0 && groundAt(t, keyX(e.cell), keyZ(e.cell)) === 0;
                    return water ? no('floors cannot go on water') : no('a floor needs firm ground or the top of a solid block');
                }
                const b = w.blocks.get(e.cell);
                if (b && !blockKeepsFloor(w, t, e.cell, b.kind)) return no('a floor cannot share a cell with a {kind}', {
                    kind: b.kind
                });
                if (w.floors.get(e.cell) === e.floor) return no('there is already a {kind} there', {
                    kind: e.floor
                });
                return yes;
            }
        case 'placeEdge':
            {
                if (!edgeInGrid(e.edge)) return no('outside the map');
                if (!EDGE_KINDS.includes(e.kind)) return no('unknown edge piece');
                if (w.edges.get(e.edge) === e.kind) return no('there is already a {kind} there', {
                    kind: e.kind
                });
                if (!edgeIsValid(w, t, e.edge)) return no('a {kind} edge needs open, firm ground on at least one side', {
                    kind: e.kind
                });
                return yes;
            }
        case 'eraseBlock':
            if (!cellInGrid(e.cell)) return no('outside the map');
            return w.blocks.has(e.cell) ? yes : no('nothing there');
        case 'eraseFloor':
            if (!cellInGrid(e.cell)) return no('outside the map');
            return w.floors.has(e.cell) ? yes : no('nothing there');
        case 'eraseEdge':
            if (!edgeInGrid(e.edge)) return no('outside the map');
            return w.edges.has(e.edge) ? yes : no('nothing there');
        case 'setKind':
            {
                if (!cellInGrid(e.cell)) return no('outside the map');
                const b = w.blocks.get(e.cell);
                if (!b) return no('nothing there');
                if (!validPlacedKind(e.kind)) return no('unknown piece');
                if (!CHANGEABLE.has(b.kind) || !CHANGEABLE.has(e.kind)) return no('a {kind} cannot change into a {into}', {
                    kind: b.kind,
                    into: e.kind
                });
                if (b.kind === e.kind) return no('it is already a {kind}', {
                    kind: e.kind
                });
                return canPlaceBlockKind(w, t, e.cell, e.kind);
            }
        case 'setRot':
            {
                if (!cellInGrid(e.cell)) return no('outside the map');
                const b = w.blocks.get(e.cell);
                if (!b) return no('nothing there');
                if (b.kind !== 'stairs') return no('only stairs turn');
                if (!validRot(e.rot)) return no('unknown rotation');
                return yes;
            }
        case 'paint':
            {
                if (!cellInGrid(e.cell)) return no('outside the map');
                if (!w.blocks.has(e.cell)) return no('nothing there');
                if (!validColor(e.color)) return no('unknown colour');
                return yes;
            }
        case 'setRuin':
            {
                if (!cellInGrid(e.cell)) return no('outside the map');
                const b = w.blocks.get(e.cell);
                if (!b) return no('nothing there');
                if (e.ruin !== 0 && !isRuin(e.ruin)) return no('unknown damage');
                if ((b.ruin ?? 0) === e.ruin) return no(e.ruin ? 'it is already like that' : 'it is not damaged');
                return yes;
            }
        case 'repair':
            {
                if (!cellInGrid(e.cell)) return no('outside the map');
                const b = w.blocks.get(e.cell);
                if (!b) return no('nothing there');
                return b.ruin ? yes : no('it is not damaged');
            }
        case 'land':
            return canShapeLand(w, t, e);
        default:
            return no('unknown edit');
    }
}
function edgesAround(cell) {
    const out = [];
    for(let d = 0; d < 4; d = d + 1){
        const e = edgeOf(cell, d);
        if (e !== NO_CELL) out.push(e);
    }
    return out;
}
export function applyEdit(w, t, e) {
    const v = canApply(w, t, e);
    if (!v.ok) throw new Error(`applyEdit(${e?.type}): ${v.reason}`);
    t = islandOf(w, t);
    switch(e.type){
        case 'placeBlock':
            {
                let color;
                if (e.color !== 'auto') color = e.color;
                else if (e.from !== null && e.from !== undefined && w.blocks.has(e.from)) color = w.blocks.get(e.from).color;
                else color = bareGroundColor(w.seed, e.cell, e.kind);
                let rot = 0;
                if (e.kind === 'stairs') rot = e.rot ?? stairsUpDirs(w, t, e.cell)[0] ?? 0;
                const blocks = new Map(w.blocks);
                const style = e.kind === 'house' && e.style ? e.style : 0;
                blocks.set(e.cell, style ? {
                    kind: e.kind,
                    color,
                    rot,
                    seq: w.nextSeq,
                    style
                } : {
                    kind: e.kind,
                    color,
                    rot,
                    seq: w.nextSeq
                });
                const next = {
                    ...w,
                    blocks,
                    nextSeq: w.nextSeq + 1
                };
                return afterBlockChange(next, t, e.cell);
            }
        case 'placeFloor':
            {
                const floors = new Map(w.floors);
                floors.set(e.cell, e.floor);
                return {
                    ...w,
                    floors
                };
            }
        case 'placeEdge':
            {
                const edges = new Map(w.edges);
                edges.set(e.edge, e.kind);
                return {
                    ...w,
                    edges
                };
            }
        case 'eraseBlock':
            {
                const blocks = new Map(w.blocks);
                blocks.delete(e.cell);
                const next = {
                    ...w,
                    blocks
                };
                return afterErase(next, t, e.cell);
            }
        case 'eraseFloor':
            {
                const floors = new Map(w.floors);
                floors.delete(e.cell);
                return {
                    ...w,
                    floors
                };
            }
        case 'eraseEdge':
            {
                const edges = new Map(w.edges);
                edges.delete(e.edge);
                return {
                    ...w,
                    edges
                };
            }
        case 'setKind':
            {
                const blocks = new Map(w.blocks);
                blocks.set(e.cell, {
                    ...w.blocks.get(e.cell),
                    kind: e.kind
                });
                return afterBlockChange({
                    ...w,
                    blocks
                }, t, e.cell);
            }
        case 'setRot':
            {
                const blocks = new Map(w.blocks);
                blocks.set(e.cell, {
                    ...w.blocks.get(e.cell),
                    rot: e.rot
                });
                return {
                    ...w,
                    blocks
                };
            }
        case 'paint':
            {
                const blocks = new Map(w.blocks);
                blocks.set(e.cell, {
                    ...w.blocks.get(e.cell),
                    color: e.color
                });
                return {
                    ...w,
                    blocks
                };
            }
        case 'setRuin':
        case 'repair':
            {
                const blocks = new Map(w.blocks);
                const { ruin: _old, ...rest } = w.blocks.get(e.cell);
                const ruin = e.type === 'setRuin' ? e.ruin : 0;
                blocks.set(e.cell, ruin ? {
                    ...rest,
                    ruin
                } : rest);
                return {
                    ...w,
                    blocks
                };
            }
        case 'land':
            {
                const r = shapeLand(w, t, e);
                return typeof r === 'string' ? w : r.world;
            }
    }
}
export function applyEdits(w, t, edits) {
    let cur = w;
    let mine = null;
    let applied = 0;
    for (const e of edits){
        if (!canApply(cur, t, e).ok) continue;
        if (e.type === 'setRuin' || e.type === 'repair') {
            if (!mine || cur.blocks !== mine) cur = {
                ...cur,
                blocks: mine = new Map(cur.blocks)
            };
            const { ruin: _old, ...rest } = mine.get(e.cell);
            const ruin = e.type === 'setRuin' ? e.ruin : 0;
            mine.set(e.cell, ruin ? {
                ...rest,
                ruin
            } : rest);
        } else {
            cur = applyEdit(cur, t, e);
        }
        applied++;
    }
    return {
        world: applied === 0 ? w : cur,
        applied
    };
}
function afterBlockChange(next, t, cell) {
    const block = next.blocks.get(cell);
    let floors = next.floors;
    if (floors.has(cell) && !blockKeepsFloor(next, t, cell, block.kind)) {
        const f = new Map(floors);
        f.delete(cell);
        floors = f;
    }
    let edges = null;
    if (placedInfo(block.kind).solid) {
        for (const e of edgesAround(cell)){
            if (!next.edges.has(e)) continue;
            const [a, b] = edgeCells(e);
            if (isSolid(next, t, a) && isSolid(next, t, b)) (edges ??= new Map(next.edges)).delete(e);
        }
    }
    return floors === next.floors && !edges ? next : {
        ...next,
        floors,
        edges: edges ?? next.edges
    };
}
function afterErase(next, t, cell) {
    const up = above(cell);
    if (up === NO_CELL) return next;
    let floors = next.floors;
    if (floors.has(up) && !onWalkableTop(next, t, up)) {
        const f = new Map(floors);
        f.delete(up);
        floors = f;
    }
    let edges = null;
    for (const e of edgesAround(up)){
        if (next.edges.has(e) && !edgeIsValid(next, t, e)) (edges ??= new Map(next.edges)).delete(e);
    }
    return floors === next.floors && !edges ? next : {
        ...next,
        floors,
        edges: edges ?? next.edges
    };
}
export function nextChangeKind(w, t, cell) {
    const b = w.blocks.get(cell);
    if (!b || !CHANGEABLE.has(b.kind)) return null;
    const cycle = [
        'auto',
        ...AUTO_KINDS
    ];
    for(let i = 1; i < cycle.length; i++){
        const k = cycle[(cycle.indexOf(b.kind) + i) % cycle.length];
        if (canApply(w, t, {
            type: 'setKind',
            cell,
            kind: k
        }).ok) return k;
    }
    return null;
}
