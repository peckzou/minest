import { above, columnIndex, E, edgeCells, keyX, keyY, keyZ, neighbor, NO_CELL, S, SIZE_Y, turn, unedge } from '../core/grid.js';
import { KINDS } from '../core/kinds.js';
import { hash } from '../core/rand.js';
import { EDGE_ID_BASE, FLOOR_ID_BASE } from './plan.js';
const seeds = new Map();
let seedsFor = NaN;
export function structureSeed(worldSeed, id) {
    if (worldSeed !== seedsFor) {
        seeds.clear();
        seedsFor = worldSeed;
    }
    let s = seeds.get(id);
    if (s === undefined) {
        if (seeds.size > 1 << 16) seeds.clear();
        seeds.set(id, s = hash(worldSeed, 'structure', id));
    }
    return s;
}
const styles = new WeakMap();
export function structureStyle(w, s) {
    let style = styles.get(s);
    if (style === undefined) {
        style = 0;
        for (const c of s.cells){
            const b = w.blocks.get(c);
            if (b?.seq === s.id) {
                style = b.style ?? 0;
                break;
            }
        }
        styles.set(s, style);
    }
    return style;
}
class UnionFind {
    parent;
    constructor(n){
        this.parent = new Int32Array(n);
        for(let i = 0; i < n; i++)this.parent[i] = i;
    }
    find(i) {
        let r = i;
        while(this.parent[r] !== r)r = this.parent[r];
        while(this.parent[i] !== r){
            const next = this.parent[i];
            this.parent[i] = r;
            i = next;
        }
        return r;
    }
    union(a, b) {
        const ra = this.find(a);
        const rb = this.find(b);
        if (ra !== rb) this.parent[Math.max(ra, rb)] = Math.min(ra, rb);
    }
}
function blocksMerge(w, kind, a, b, dir) {
    const info = KINDS[kind];
    const ba = w.blocks.get(a);
    const bb = w.blocks.get(b);
    if (info.mergeNeedsColor && ba.color !== bb.color) return false;
    switch(info.merge){
        case 'none':
            return false;
        case 'touching':
            return true;
        case 'vertical':
            return dir === 'up';
        case 'run':
            if (kind === 'arch') return true;
            if (kind === 'fence' || kind === 'wall') return dir !== 'up';
            if (kind === 'stairs') {
                if (ba.rot !== bb.rot || dir === 'up') return false;
                return dir === turn(ba.rot, 1) || dir === turn(ba.rot, 3);
            }
            return false;
    }
}
const BUILDINGS = new Set([
    'house',
    'tower',
    'lighthouse',
    'windmill'
]);
function restsOnStep(w, t, kinds, cell) {
    if (keyY(cell) < t.height[columnIndex(keyX(cell), keyZ(cell))]) return true;
    if (!w.blocks.has(cell)) return false;
    const k = kinds.get(cell);
    return k !== undefined && KINDS[k].solid && !BUILDINGS.has(k);
}
export function buildStructures(w, t, kinds) {
    const structures = new Map();
    const structureAt = new Map();
    const floorAt = new Map();
    const edgeAt = new Map();
    const cells = [
        ...w.blocks.keys()
    ].sort((a, b)=>a - b);
    const edges = [
        ...w.edges.keys()
    ].sort((a, b)=>a - b);
    const index = new Map();
    cells.forEach((c, i)=>index.set(c, i));
    const uf = new UnionFind(cells.length + edges.length);
    const tryMerge = (i, cell, kind, n, dir)=>{
        if (n === NO_CELL || kinds.get(n) !== kind) return;
        if (blocksMerge(w, kind, cell, n, dir)) uf.union(i, index.get(n));
    };
    for(let i = 0; i < cells.length; i++){
        const cell = cells[i];
        const kind = kinds.get(cell);
        if (KINDS[kind].merge === 'none') continue;
        tryMerge(i, cell, kind, neighbor(cell, E), E);
        tryMerge(i, cell, kind, neighbor(cell, S), S);
        tryMerge(i, cell, kind, above(cell), 'up');
        if (kind === 'house') {
            for(let d = 0; d < 4; d = d + 1){
                const side = neighbor(cell, d);
                if (side === NO_CELL) continue;
                const up = above(side);
                if (up === NO_CELL || kinds.get(up) !== 'house' || w.blocks.get(up).color !== w.blocks.get(cell).color) continue;
                if (!restsOnStep(w, t, kinds, side)) continue;
                uf.union(i, index.get(up));
            }
        }
        if (kind === 'stairs') {
            const rot = w.blocks.get(cell).rot;
            const fwd = neighbor(cell, rot);
            const next = fwd === NO_CELL ? NO_CELL : above(fwd);
            if (next !== NO_CELL && kinds.get(next) === 'stairs' && w.blocks.get(next).rot === rot) uf.union(i, index.get(next));
        }
    }
    const corners = new Map();
    const cornerKey = (x, z, y, kind)=>((y * 256 + z) * 256 + x) * 2 + (kind === 'wall' ? 1 : 0);
    for(let j = 0; j < edges.length; j++){
        const e = edges[j];
        const kind = w.edges.get(e);
        const { cell, side } = unedge(e);
        const x = keyX(cell);
        const z = keyZ(cell);
        const y = keyY(cell);
        const ends = side === 'E' ? [
            [
                x + 1,
                z
            ],
            [
                x + 1,
                z + 1
            ]
        ] : [
            [
                x,
                z + 1
            ],
            [
                x + 1,
                z + 1
            ]
        ];
        for (const [cx, cz] of ends){
            const k = cornerKey(cx, cz, y, kind);
            const list = corners.get(k);
            if (list) {
                uf.union(cells.length + j, cells.length + list[0]);
                list.push(j);
            } else corners.set(k, [
                j
            ]);
        }
        for (const c of edgeCells(e)){
            if (c !== NO_CELL && kinds.get(c) === kind) uf.union(cells.length + j, index.get(c));
        }
    }
    const groups = new Map();
    const groupOf = (root)=>{
        let g = groups.get(root);
        if (!g) groups.set(root, g = {
            cells: [],
            edges: []
        });
        return g;
    };
    for(let i = 0; i < cells.length; i++)groupOf(uf.find(i)).cells.push(cells[i]);
    for(let j = 0; j < edges.length; j++)groupOf(uf.find(cells.length + j)).edges.push(edges[j]);
    for (const g of groups.values()){
        let id;
        let kind;
        let color = 0;
        if (g.cells.length) {
            let lowest = w.blocks.get(g.cells[0]);
            for (const c of g.cells){
                const b = w.blocks.get(c);
                if (b.seq < lowest.seq) lowest = b;
            }
            id = lowest.seq;
            color = lowest.color;
            kind = kinds.get(g.cells[0]);
        } else {
            id = EDGE_ID_BASE + g.edges[0];
            kind = w.edges.get(g.edges[0]);
        }
        structures.set(id, {
            id,
            kind,
            color,
            seed: structureSeed(w.seed, id),
            cells: g.cells,
            edges: g.edges,
            hash: 0
        });
        for (const c of g.cells)structureAt.set(c, id);
        for (const e of g.edges)edgeAt.set(e, id);
    }
    const fcells = [
        ...w.floors.keys()
    ].sort((a, b)=>a - b);
    const findex = new Map();
    fcells.forEach((c, i)=>findex.set(c, i));
    const fu = new UnionFind(fcells.length);
    const onTerrain = (c)=>keyY(c) === t.height[columnIndex(keyX(c), keyZ(c))];
    for(let i = 0; i < fcells.length; i++){
        const cell = fcells[i];
        const kind = w.floors.get(cell);
        for (const d of [
            E,
            S
        ]){
            const n = neighbor(cell, d);
            if (n === NO_CELL) continue;
            if (w.floors.get(n) === kind) fu.union(i, findex.get(n));
            if (!onTerrain(cell) || kind === 'field') continue;
            for (const dy of [
                1,
                -1
            ]){
                const y = keyY(n) + dy;
                if (y < 0 || y >= SIZE_Y) continue;
                const m = n + dy * (1 << 16);
                if (w.floors.get(m) === kind && onTerrain(m)) fu.union(i, findex.get(m));
            }
        }
    }
    const fgroups = new Map();
    for(let i = 0; i < fcells.length; i++){
        const r = fu.find(i);
        const list = fgroups.get(r);
        if (list) list.push(fcells[i]);
        else fgroups.set(r, [
            fcells[i]
        ]);
    }
    for (const list of fgroups.values()){
        const id = FLOOR_ID_BASE + list[0];
        structures.set(id, {
            id,
            kind: w.floors.get(list[0]),
            color: 0,
            seed: structureSeed(w.seed, id),
            cells: list,
            edges: [],
            hash: 0
        });
        for (const c of list)floorAt.set(c, id);
    }
    return {
        structures,
        structureAt,
        floorAt,
        edgeAt
    };
}
