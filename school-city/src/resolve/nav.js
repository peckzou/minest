import { above, below, columnIndex, E, edgeOf, key, keyY, neighbor, NO_CELL, opposite, S, SIZE_X, SIZE_Y, SIZE_Z } from '../core/grid.js';
import { MAT } from '../core/world.js';
import { NAV } from '../style/people.js';
import { occupied } from '../minest/decor.js';
import { roofRegions } from './facts/roofs.fact.js';
import { EMPTY_NAV } from './plan.js';
const FLAT = {};
const POST = {
    centre: 'clutter',
    edge: 'steer'
};
const BULK = {
    centre: 'clutter',
    edge: 'block'
};
const RUN = {
    edge: 'cut'
};
const WAY = {
    edge: 'gate'
};
const FOOTPRINTS = {
    tuft: FLAT,
    'beach-find': FLAT,
    'worn-track': FLAT,
    'dirt-trail': FLAT,
    reeds: FLAT,
    'lily-pads': FLAT,
    creeper: FLAT,
    doorstep: FLAT,
    'garden-fence': RUN,
    'garden-fence/gate': WAY,
    hedge: RUN,
    'hedge/gap': WAY,
    'retaining-wall': RUN,
    espalier: RUN,
    bench: BULK,
    'cafe-table': BULK,
    'flower-bed': BULK,
    'net-rack': BULK,
    trough: BULK,
    shed: BULK,
    woodpile: BULK,
    'wall-fountain': BULK,
    'street-tree': BULK,
    'goods-stack': BULK,
    cart: BULK,
    kiosk: BULK,
    grazer: BULK,
    'veg-patch': BULK,
    'role-prop/net': BULK,
    sward: FLAT,
    paving: FLAT,
    'bleaching-sheet': FLAT,
    'hedge/wild': RUN,
    'field-gate': WAY,
    'wall-booth': BULK,
    'store-door': BULK,
    'niche-bench': BULK,
    stable: BULK,
    hay: BULK,
    compost: BULK,
    'drying-line': BULK,
    pergola: BULK,
    'market-cross': BULK,
    'stepping-stones': BULK,
    'slip-rail': RUN
};
function footprintOf(type, variant) {
    return (variant !== undefined ? FOOTPRINTS[`${type}/${variant}`] : undefined) ?? FOOTPRINTS[type] ?? POST;
}
const EDGE_SLOT = {
    n: 0,
    e: 1,
    s: 2,
    w: 3
};
const DECK_KINDS = new Set([
    'dock',
    'arch',
    'marble'
]);
export function otherEnd(link, node) {
    return link.a === node ? link.b : link.a;
}
export function connected(nav, a, b) {
    return a >= 0 && b >= 0 && nav.part[a] === nav.part[b];
}
export function usableDoors(nav, structure) {
    const out = [];
    for (const i of nav.doorsOf.get(structure) ?? []){
        const d = nav.doors[i];
        if (d.node >= 0) out.push(d);
    }
    return out.sort((a, b)=>Number(b.main) - Number(a.main));
}
export function buildNav(shape, draft) {
    const { world, terrain, kinds } = shape;
    const cluttered = new Set();
    const propEdges = new Map();
    for (const p of draft.props){
        if (!('cell' in p.at)) continue;
        const foot = footprintOf(p.type, p.variant);
        if (p.at.pos === 'c') {
            if (foot.centre) cluttered.add(p.at.cell);
            continue;
        }
        const side = EDGE_SLOT[p.at.pos];
        if (side === undefined || !foot.edge) continue;
        const e = edgeOf(p.at.cell, side);
        if (e === NO_CELL) continue;
        const had = propEdges.get(e);
        const now = foot.edge === 'cut' ? 2 : foot.edge === 'gate' ? 1 : foot.edge === 'block' ? 4 : 3;
        if (had === undefined || now === 2 || now === 1 && had !== 2 || now === 4 && had === 3) propEdges.set(e, now);
    }
    const terrace = new Set();
    const terraceRegions = [];
    const gateCells = new Map();
    const gateEdges = new Set();
    const archPassage = new Map();
    const trails = new Set();
    const steps = [];
    const doorFeatures = [];
    const pavilionFloors = [];
    let regions = null;
    for (const f of shape.features){
        switch(f.type){
            case 'roof':
                {
                    if (f.variant !== 'flat' || f.region === undefined) break;
                    regions ??= roofRegions(shape.facts);
                    const region = regions.byStructure.get(f.structure)?.find((r)=>r.index === f.region);
                    if (!region) break;
                    const pierced = new Set(region.pierced);
                    const cells = region.cells.filter((c)=>!pierced.has(c));
                    for (const c of cells)terrace.add(c);
                    terraceRegions.push({
                        structure: f.structure,
                        cells
                    });
                    break;
                }
            case 'gate':
                if (f.cell !== undefined && f.dir !== undefined) gateCells.set(f.cell, f.dir);
                else if (f.edge !== undefined) gateEdges.add(f.edge);
                break;
            case 'arch-opening':
                {
                    if (f.cell === undefined || f.dir === undefined) break;
                    const p = f.params ?? {};
                    const open = (lo, hi)=>lo !== undefined && hi !== undefined && lo <= 0.35 && hi >= 0.65;
                    if (open(p.lo, p.hi) || open(p.lo2, p.hi2)) archPassage.set(f.cell, f.dir);
                    break;
                }
            case 'trail':
                if (f.cell !== undefined) trails.add(f.cell);
                break;
            case 'terrain-steps':
                if (f.cell !== undefined && f.dir !== undefined) steps.push({
                    cell: f.cell,
                    dir: f.dir
                });
                break;
            case 'door':
                doorFeatures.push(f);
                break;
            case 'pavilion-floor':
                if (f.cell !== undefined) pavilionFloors.push(f);
                break;
            default:
        }
    }
    const heightAt = (c)=>terrain.height[columnIndex(c & 255, c >> 8 & 255)];
    const walkableTop = (c)=>{
        if (c === NO_CELL) return false;
        const h = heightAt(c);
        const y = keyY(c);
        if (y < h) return y === h - 1;
        const k = kinds.get(c);
        return k !== undefined && (DECK_KINDS.has(k) || k === 'house' && terrace.has(c));
    };
    const found = new Map();
    const surfaceOn = (c)=>{
        const floor = world.floors.get(c);
        if (floor) return floor === 'field' ? 'garden' : floor;
        if (trails.has(c)) return 'trail';
        const under = below(c);
        if (under !== NO_CELL && keyY(under) < heightAt(under)) {
            return terrain.material[columnIndex(c & 255, c >> 8 & 255)] === MAT.sand ? 'sand' : 'grass';
        }
        return under !== NO_CELL && kinds.get(under) === 'house' ? 'roof' : 'deck';
    };
    const node = (cell, surface, extra)=>{
        if (occupied.has(cell)) return;
        const clutter = cluttered.has(cell);
        found.set(cell, {
            cell,
            surface,
            cost: NAV[surface] + (clutter ? NAV.clutter : 0),
            ...clutter ? {
                clutter
            } : {},
            ...extra
        });
    };
    const stand = (c)=>{
        if (c === NO_CELL || found.has(c)) return;
        const k = kinds.get(c);
        if (k === undefined) node(c, surfaceOn(c));
        else if (k === 'fence' || k === 'wall') {
            const passage = gateCells.get(c);
            if (passage !== undefined) node(c, surfaceOn(c), {
                passage
            });
        }
    };
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const h = terrain.height[columnIndex(x, z)];
            if (h > 0 && h < SIZE_Y) stand(key(x, h, z));
        }
    }
    for (const f of pavilionFloors){
        const lift = (f.params ?? {}).lift ?? 0;
        node(f.cell, 'deck', {
            lift,
            pavilion: f.structure,
            ...f.dir !== undefined ? {
                entry: f.dir
            } : {}
        });
    }
    for (const [c, k] of kinds){
        if (k === 'stairs') {
            node(c, 'stairs', {
                rot: world.blocks.get(c)?.rot ?? 0
            });
            continue;
        }
        if (k === 'arch') {
            const passage = archPassage.get(c);
            const under = below(c);
            if (passage !== undefined && under !== NO_CELL && walkableTop(under)) node(c, surfaceOn(c), {
                passage
            });
        }
        if (DECK_KINDS.has(k) || k === 'house' && terrace.has(c)) stand(above(c));
    }
    if (found.size === 0) return EMPTY_NAV;
    const nodes = [
        ...found.values()
    ].sort((a, b)=>a.cell - b.cell);
    const nodeAt = new Map();
    for(let i = 0; i < nodes.length; i++)nodeAt.set(nodes[i].cell, i);
    const at = (c)=>c === NO_CELL ? -1 : nodeAt.get(c) ?? -1;
    const links = [];
    const opens = (n, d)=>{
        if (n.rot !== undefined) return d === opposite(n.rot);
        if (n.passage !== undefined) return (d & 1) === (n.passage & 1);
        return true;
    };
    const edgeBetween = (c, d)=>{
        const e = edgeOf(c, d);
        if (e === NO_CELL || !world.edges.has(e)) return 0;
        return gateEdges.has(e) ? 1 : 2;
    };
    for(let i = 0; i < nodes.length; i++){
        const n = nodes[i];
        for (const d of [
            E,
            S
        ]){
            const j = at(neighbor(n.cell, d));
            if (j < 0) continue;
            const m = nodes[j];
            let edge = edgeBetween(n.cell, d);
            if (edge === 0) {
                const prop = propEdges.get(edgeOf(n.cell, d)) ?? 0;
                const oneFloor = shape.floorAt.get(n.cell) !== undefined && shape.floorAt.get(n.cell) === shape.floorAt.get(m.cell);
                edge = prop === 2 && oneFloor ? 3 : prop;
            }
            if (edge === 2) continue;
            if (n.pavilion !== undefined || m.pavilion !== undefined) {
                if (n.pavilion === m.pavilion) {
                    links.push({
                        a: i,
                        b: j,
                        via: 'walk',
                        cost: 0
                    });
                    continue;
                }
                const inside = n.pavilion !== undefined ? n : m;
                const out = inside === n ? d : opposite(d);
                if (inside.entry !== out || n.pavilion !== undefined && m.pavilion !== undefined) continue;
                if (!opens(inside === n ? m : n, opposite(out))) continue;
                links.push({
                    a: i,
                    b: j,
                    via: 'gate',
                    cost: NAV.gate
                });
                continue;
            }
            const sameFlight = n.rot !== undefined && m.rot === n.rot && (d & 1) !== (n.rot & 1);
            if (!sameFlight && !(opens(n, d) && opens(m, opposite(d)))) continue;
            const gate = edge === 1 || n.passage !== undefined && kinds.get(n.cell) !== 'arch' || m.passage !== undefined && kinds.get(m.cell) !== 'arch';
            links.push({
                a: i,
                b: j,
                via: gate ? 'gate' : 'walk',
                cost: gate ? NAV.gate : edge === 4 ? NAV.clutter : 0,
                ...edge >= 3 ? {
                    post: true
                } : {}
            });
        }
        if (n.rot !== undefined) {
            const ahead = neighbor(n.cell, n.rot);
            const head = ahead === NO_CELL ? NO_CELL : above(ahead);
            const j = at(head);
            if (j >= 0) {
                const m = nodes[j];
                const back = opposite(n.rot);
                const ok = m.rot !== undefined ? m.rot === n.rot : opens(m, back) && edgeBetween(head, back) !== 2;
                if (ok) links.push({
                    a: i,
                    b: j,
                    via: 'stairs',
                    cost: 0
                });
            }
        }
    }
    for (const s of steps){
        const up = neighbor(s.cell, s.dir);
        const i = at(s.cell), j = at(up === NO_CELL ? NO_CELL : above(up));
        if (i < 0 || j < 0) continue;
        if (!opens(nodes[i], s.dir) || !opens(nodes[j], opposite(s.dir))) continue;
        links.push({
            a: i,
            b: j,
            via: 'steps',
            cost: NAV.steps
        });
    }
    const doors = [];
    for (const f of doorFeatures){
        if (f.cell === undefined) continue;
        const params = f.params ?? {};
        const socket = shape.socketsByOwner.get(f.id)?.find((s)=>s.type === 'door')?.id;
        const door = {
            structure: f.structure,
            cell: f.cell,
            dir: f.dir,
            node: -1,
            feature: f.id,
            ...socket !== undefined ? {
                socket
            } : {},
            main: params.main === 1,
            hatch: f.variant === 'hatch' || f.dir === undefined,
            drop: 0
        };
        if (door.hatch) {
            door.node = at(shape.structureAt.get(f.cell) === f.structure ? above(f.cell) : f.cell);
            delete door.dir;
        } else {
            const out = neighbor(f.cell, f.dir);
            if (out !== NO_CELL && edgeBetween(f.cell, f.dir) !== 2) {
                const level = at(out);
                if (level >= 0) {
                    if (opens(nodes[level], opposite(f.dir))) door.node = level;
                } else {
                    const under = at(below(out));
                    if (under >= 0) {
                        const n = nodes[under];
                        if (n.rot !== undefined) {
                            if (n.rot === opposite(f.dir)) door.node = under;
                        } else if (n.passage === undefined && (params.steps ?? 0) > 0) {
                            door.node = under;
                            door.drop = 1;
                        }
                    }
                }
            }
        }
        doors.push(door);
    }
    for (const region of terraceRegions){
        if (shape.structures.get(region.structure)?.kind !== 'house') continue;
        const cells = region.cells.map((c)=>above(c)).filter((c)=>at(c) >= 0);
        if (cells.length === 0) continue;
        const onIt = new Set(cells.map((c)=>at(c)));
        if (doors.some((d)=>d.structure === region.structure && onIt.has(d.node))) continue;
        const cell = cells.reduce((a, b)=>Math.min(a, b));
        doors.push({
            structure: region.structure,
            cell,
            node: at(cell),
            feature: `hatch@${cell}`,
            main: false,
            hatch: true,
            drop: 0
        });
    }
    const doorsOf = new Map();
    for(let i = 0; i < doors.length; i++){
        const list = doorsOf.get(doors[i].structure);
        if (list) list.push(i);
        else doorsOf.set(doors[i].structure, [
            i
        ]);
    }
    for (const [structure, list] of [
        ...doorsOf
    ].sort((a, b)=>a[0] - b[0])){
        const usable = list.filter((i)=>doors[i].node >= 0);
        for(let p = 0; p < usable.length; p++){
            for(let q = p + 1; q < usable.length; q++){
                const da = doors[usable[p]], db = doors[usable[q]];
                if (da.node === db.node) continue;
                const seconds = Math.max(1, Math.abs(keyY(da.cell) - keyY(db.cell))) * NAV.interiorSeconds;
                links.push({
                    a: da.node,
                    b: db.node,
                    via: 'interior',
                    cost: seconds * NAV.interiorCost,
                    structure,
                    seconds,
                    doorA: usable[p],
                    doorB: usable[q]
                });
            }
        }
    }
    const linkStart = new Int32Array(nodes.length + 1);
    for (const l of links){
        linkStart[l.a + 1]++;
        linkStart[l.b + 1]++;
    }
    for(let i = 0; i < nodes.length; i++)linkStart[i + 1] += linkStart[i];
    const linkOf = new Int32Array(links.length * 2);
    const fill = linkStart.slice(0, nodes.length);
    for(let l = 0; l < links.length; l++){
        linkOf[fill[links[l].a]++] = l;
        linkOf[fill[links[l].b]++] = l;
    }
    const part = new Int32Array(nodes.length).fill(-1);
    const floorCounts = [];
    const stack = [];
    for(let i = 0; i < nodes.length; i++){
        if (part[i] !== -1) continue;
        const id = floorCounts.length;
        let floors = 0;
        part[i] = id;
        stack.push(i);
        while(stack.length > 0){
            const n = stack.pop();
            const s = nodes[n].surface;
            if (s === 'path' || s === 'plaza' || s === 'garden') floors++;
            for(let k = linkStart[n]; k < linkStart[n + 1]; k++){
                const o = otherEnd(links[linkOf[k]], n);
                if (part[o] === -1) {
                    part[o] = id;
                    stack.push(o);
                }
            }
        }
        floorCounts.push(floors);
    }
    const narrow = new Uint8Array(nodes.length);
    for(let i = 0; i < nodes.length; i++){
        const n = nodes[i];
        if (n.passage !== undefined) narrow[i] = 1;
        else if (n.rot !== undefined) {
            const beside = (d)=>{
                const j = at(neighbor(n.cell, d));
                return j >= 0 && nodes[j].rot === n.rot;
            };
            narrow[i] = beside(n.rot + 1 & 3) || beside(n.rot + 3 & 3) ? 0 : 1;
        }
    }
    const runOf = new Int32Array(links.length).fill(-1);
    const runs = [];
    const single = (l)=>l.via !== 'interior' && (l.via === 'steps' || l.via === 'gate' || narrow[l.a] === 1 || narrow[l.b] === 1);
    for(let l = 0; l < links.length; l++){
        if (runOf[l] !== -1 || !single(links[l])) continue;
        const id = runs.length;
        const members = [];
        const ends = new Set();
        const queue = [
            l
        ];
        runOf[l] = id;
        while(queue.length > 0){
            const cur = queue.pop();
            members.push(cur);
            for (const n of [
                links[cur].a,
                links[cur].b
            ]){
                if (!narrow[n]) {
                    ends.add(n);
                    continue;
                }
                for(let k = linkStart[n]; k < linkStart[n + 1]; k++){
                    const o = linkOf[k];
                    if (runOf[o] === -1 && single(links[o])) {
                        runOf[o] = id;
                        queue.push(o);
                    }
                }
            }
        }
        runs.push({
            id,
            links: members.sort((a, b)=>a - b),
            ends: [
                ...ends
            ].sort((a, b)=>a - b)
        });
    }
    return {
        nodes,
        links,
        nodeAt,
        linkStart,
        linkOf,
        doors,
        doorsOf,
        part,
        partFloors: Int32Array.from(floorCounts),
        runs,
        runOf
    };
}
