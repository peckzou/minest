import { editsOf } from '../terrain/land.js';
import { below, columnIndex, edgeCells, edgeOf, inBounds, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_X, SIZE_Y, SIZE_Z } from '../core/grid.js';
import { KINDS, PALETTE_SIZE, placedInfo } from '../core/kinds.js';
import { rand } from '../core/rand.js';
import { bareGroundColor, canApply, emptyWorld, isSolid, stairsUpDirs } from '../world/world.js';
export const CLAIM = {
    street: 1,
    built: 2,
    keep: 4,
    open: 8,
    clear: 16
};
export class Grower {
    terrain;
    seed;
    world;
    made = [];
    claim = new Uint8Array(SIZE_X * SIZE_Z);
    owner = new Int16Array(SIZE_X * SIZE_Z);
    streetOf = new Int16Array(SIZE_X * SIZE_Z);
    district = 0;
    refused = 0;
    claimVersion = 0;
    sats = new Map();
    sumH;
    sumH2;
    constructor(terrain, seed){
        this.terrain = terrain;
        this.seed = seed;
        const w = emptyWorld(terrain.seed);
        this.world = {
            ...w,
            blocks: new Map(),
            floors: new Map(),
            edges: new Map()
        };
        const edits = editsOf(terrain);
        if (edits) this.world = {
            ...this.world,
            terrainEdits: edits
        };
        this.sumH = sat((x, z)=>this.h(x, z), Float64Array);
        this.sumH2 = sat((x, z)=>this.h(x, z) ** 2, Float64Array);
    }
    blockedIn(x0, z0, x1, z1, bits, water = true) {
        const all = (x1 - x0 + 1) * (z1 - z0 + 1);
        const cx0 = Math.max(0, x0), cz0 = Math.max(0, z0), cx1 = Math.min(SIZE_X - 1, x1), cz1 = Math.min(SIZE_Z - 1, z1);
        if (cx0 > cx1 || cz0 > cz1) return water ? all : 0;
        const id = bits | (water ? 0x100 : 0);
        let cached = this.sats.get(id);
        if (!cached || cached.version !== this.claimVersion) {
            const blocked = (x, z)=>water && this.h(x, z) === 0 || (this.claim[columnIndex(x, z)] & bits) !== 0 ? 1 : 0;
            cached = {
                version: this.claimVersion,
                table: sat(blocked, Int32Array)
            };
            this.sats.set(id, cached);
        }
        const inside = (cx1 - cx0 + 1) * (cz1 - cz0 + 1);
        return (water ? all - inside : 0) + query(cached.table, cx0, cz0, cx1, cz1);
    }
    flatIn(x0, z0, x1, z1) {
        if (x0 < 0 || z0 < 0 || x1 >= SIZE_X || z1 >= SIZE_Z) return -1;
        const n = (x1 - x0 + 1) * (z1 - z0 + 1);
        const s = query(this.sumH, x0, z0, x1, z1), s2 = query(this.sumH2, x0, z0, x1, z1);
        const h = this.h(x0, z0);
        return h > 0 && s === n * h && s2 === n * h * h ? h : -1;
    }
    rand(...parts) {
        return rand(this.seed, 'townmaker', ...parts);
    }
    int(min, max, ...parts) {
        return min + Math.floor(this.rand(...parts) * (max - min + 1));
    }
    chance(p, ...parts) {
        return this.rand(...parts) < p;
    }
    h(x, z) {
        return inColumnBounds(x, z) ? this.terrain.height[columnIndex(x, z)] : 0;
    }
    inMap(x, z) {
        return inColumnBounds(x, z);
    }
    top(x, z) {
        const y = this.h(x, z);
        for(let level = SIZE_Y - 1; level >= y; level--){
            if (this.world.blocks.has(key(x, level, z))) return level + 1;
        }
        return y;
    }
    block(x, y, z) {
        return inBounds(x, y, z) ? this.world.blocks.get(key(x, y, z)) : undefined;
    }
    groundTaken(x, z) {
        return this.world.blocks.has(key(x, this.h(x, z), z));
    }
    claimed(x, z, bits) {
        return inColumnBounds(x, z) && (this.claim[columnIndex(x, z)] & bits) !== 0;
    }
    free(x, z) {
        return inColumnBounds(x, z) && this.claim[columnIndex(x, z)] === 0;
    }
    mark(x, z, bits) {
        if (!inColumnBounds(x, z)) return;
        const i = columnIndex(x, z);
        if ((this.claim[i] | bits) !== this.claim[i]) this.claimVersion++;
        this.claim[i] = this.claim[i] | bits;
        if (this.owner[i] === 0 && bits !== CLAIM.street) this.owner[i] = this.district;
        if (this.streetOf[i] === 0 && (bits & CLAIM.street) !== 0) this.streetOf[i] = this.district;
    }
    edit(e) {
        if (!canApply(this.world, this.terrain, e).ok) {
            this.refused++;
            return false;
        }
        this.mutate(e);
        let y = 0;
        let ground = false;
        if (e.type === 'placeBlock' || e.type === 'placeFloor') {
            y = keyY(e.cell);
            if (e.type === 'placeFloor') {
                ground = y === this.h(keyX(e.cell), keyZ(e.cell));
            }
        } else if (e.type === 'placeEdge') y = keyY(edgeCells(e.edge)[0]);
        this.made.push({
            edit: e,
            district: this.district,
            y,
            ground
        });
        return true;
    }
    put(kind, x, y, z, color = 'auto', rot) {
        if (!inBounds(x, y, z)) return false;
        const cell = key(x, y, z);
        const under = y > 0 ? key(x, y - 1, z) : NO_CELL;
        const from = under !== NO_CELL && this.world.blocks.has(under) ? under : null;
        return this.edit({
            type: 'placeBlock',
            cell,
            kind,
            color,
            from,
            rot
        });
    }
    stack(kind, x, z, floors, color = 'auto') {
        let n = 0;
        const base = this.top(x, z);
        for(let f = 0; f < floors; f++)if (this.put(kind, x, base + f, z, color)) n++;
        return n;
    }
    floor(kind, x, z, y) {
        if (!inColumnBounds(x, z)) return false;
        let level = y ?? this.top(x, z);
        if (y === undefined && level > 0) {
            const b = this.world.blocks.get(key(x, level - 1, z));
            if (b && b.kind !== 'auto' && b.kind !== 'arch' && KINDS[b.kind].keepsFloor) level -= 1;
        }
        if (!inBounds(x, level, z)) return false;
        const cell = key(x, level, z);
        if (this.world.floors.get(cell) === kind) return true;
        return this.edit({
            type: 'placeFloor',
            cell,
            floor: kind
        });
    }
    edgePiece(x, y, z, side, kind) {
        if (!inBounds(x, y, z)) return false;
        const e = edgeOf(key(x, y, z), side);
        if (e === NO_CELL) return false;
        if (this.world.edges.get(e) === kind) return true;
        return this.edit({
            type: 'placeEdge',
            edge: e,
            kind
        });
    }
    stairs(x, z, dir) {
        const y = this.top(x, z);
        if (!inBounds(x, y, z)) return false;
        if (!stairsUpDirs(this.world, this.terrain, key(x, y, z)).includes(dir)) return false;
        return this.put('stairs', x, y, z, 0, dir);
    }
    colorFor(kind, cells, salt) {
        const avoid = new Set();
        const mine = new Set(cells.map(([x, y, z])=>key(x, y, z)));
        for (const [x, y, z] of cells){
            for (const [dx, dy, dz] of [
                [
                    1,
                    0,
                    0
                ],
                [
                    -1,
                    0,
                    0
                ],
                [
                    0,
                    0,
                    1
                ],
                [
                    0,
                    0,
                    -1
                ],
                [
                    0,
                    1,
                    0
                ],
                [
                    0,
                    -1,
                    0
                ]
            ]){
                if (!inBounds(x + dx, y + dy, z + dz)) continue;
                const k = key(x + dx, y + dy, z + dz);
                if (mine.has(k)) continue;
                const b = this.world.blocks.get(k);
                if (b && (b.kind === kind || kind === 'house' && b.kind === 'auto' || kind === 'auto' && b.kind === 'house')) avoid.add(b.color);
            }
        }
        const start = Math.floor(this.rand('colour', salt) * PALETTE_SIZE);
        for(let i = 0; i < PALETTE_SIZE; i++){
            const c = (start + i) % PALETTE_SIZE;
            if (!avoid.has(c)) return c;
        }
        return start;
    }
    mutate(e) {
        const w = this.world;
        const t = this.terrain;
        switch(e.type){
            case 'placeBlock':
                {
                    let color;
                    if (e.color !== 'auto') color = e.color;
                    else if (e.from !== null && w.blocks.has(e.from)) color = w.blocks.get(e.from).color;
                    else color = bareGroundColor(w.seed, e.cell, e.kind);
                    let rot = 0;
                    if (e.kind === 'stairs') rot = e.rot ?? stairsUpDirs(w, t, e.cell)[0] ?? 0;
                    w.blocks.set(e.cell, {
                        kind: e.kind,
                        color,
                        rot,
                        seq: w.nextSeq
                    });
                    w.nextSeq = w.nextSeq + 1;
                    const keeps = e.kind === 'arch' ? isSolid(w, t, below(e.cell)) : e.kind !== 'auto' && KINDS[e.kind].keepsFloor;
                    if (w.floors.has(e.cell) && !keeps) w.floors.delete(e.cell);
                    if (placedInfo(e.kind).solid) {
                        for(let d = 0; d < 4; d = d + 1){
                            const edge = edgeOf(e.cell, d);
                            if (edge === NO_CELL || !w.edges.has(edge)) continue;
                            const [a, b] = edgeCells(edge);
                            if (isSolid(w, t, a) && isSolid(w, t, b)) w.edges.delete(edge);
                        }
                    }
                    return;
                }
            case 'placeFloor':
                w.floors.set(e.cell, e.floor);
                return;
            case 'placeEdge':
                w.edges.set(e.edge, e.kind);
                return;
            default:
                throw new Error(`townmaker: the generator does not make '${e.type}' edits`);
        }
    }
}
const W1 = SIZE_X + 1;
function sat(value, Type) {
    const t = new Type(W1 * (SIZE_Z + 1));
    for(let z = 0; z < SIZE_Z; z++){
        let row = 0;
        for(let x = 0; x < SIZE_X; x++){
            row += value(x, z);
            t[(z + 1) * W1 + x + 1] = t[z * W1 + x + 1] + row;
        }
    }
    return t;
}
function query(t, x0, z0, x1, z1) {
    return t[(z1 + 1) * W1 + x1 + 1] - t[z0 * W1 + x1 + 1] - t[(z1 + 1) * W1 + x0] + t[z0 * W1 + x0];
}
