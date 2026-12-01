import { columnIndex, edgeKey, inColumnBounds, key, SIZE_X, SIZE_Y, SIZE_Z } from '../core/grid.js';
import { KINDS } from '../core/kinds.js';
import { islandOf } from '../terrain/land.js';
import { terrainFromHeights } from '../terrain/terrain.js';
import { applyEdit, canApply } from '../world/world.js';
export class TerrainBuilder {
    seed;
    height = new Uint8Array(SIZE_X * SIZE_Z);
    constructor(seed){
        this.seed = seed;
    }
    set(x, z, h) {
        if (inColumnBounds(x, z)) this.height[columnIndex(x, z)] = Math.max(0, Math.min(10, Math.round(h)));
        return this;
    }
    rect(x0, z0, x1, z1, h) {
        for(let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++){
            for(let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)this.set(x, z, h);
        }
        return this;
    }
    disc(cx, cz, radius, h) {
        for(let z = Math.floor(cz - radius); z <= Math.ceil(cz + radius); z++){
            for(let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++){
                if (Math.hypot(x - cx, z - cz) <= radius) this.set(x, z, h);
            }
        }
        return this;
    }
    water(x0, z0, x1, z1) {
        return this.rect(x0, z0, x1, z1, 0);
    }
    flat(h = 1) {
        return this.rect(4, 4, SIZE_X - 5, SIZE_Z - 5, h);
    }
    build() {
        return terrainFromHeights(this.seed, this.height);
    }
}
export class TownBuilder {
    terrain;
    scenarioName;
    world;
    constructor(world, terrain, scenarioName = 'scenario'){
        this.terrain = terrain;
        this.scenarioName = scenarioName;
        this.world = world;
    }
    cell(x, y, z) {
        return key(x, y, z);
    }
    ground(x, z) {
        return inColumnBounds(x, z) ? islandOf(this.world, this.terrain).height[columnIndex(x, z)] : 0;
    }
    onTerrain(x, z) {
        let y = this.ground(x, z);
        for(let level = SIZE_Y - 1; level >= y; level--){
            if (this.world.blocks.has(key(x, level, z))) {
                y = level + 1;
                break;
            }
        }
        return y;
    }
    floorLevel(x, z) {
        const y = this.onTerrain(x, z);
        const top = y > 0 ? this.world.blocks.get(key(x, y - 1, z)) : undefined;
        if (top && top.kind !== 'auto' && top.kind !== 'arch' && KINDS[top.kind].keepsFloor) return y - 1;
        return y;
    }
    edit(e, what = e.type) {
        const verdict = canApply(this.world, this.terrain, e);
        if (!verdict.ok) throw new Error(`scenario '${this.scenarioName}': ${what}: ${verdict.reason}`);
        this.world = applyEdit(this.world, this.terrain, e);
        return this;
    }
    block(kind, x, y, z, opts = {}) {
        const below = y > 0 && this.world.blocks.has(key(x, y - 1, z)) ? key(x, y - 1, z) : null;
        return this.edit({
            type: 'placeBlock',
            cell: key(x, y, z),
            kind,
            color: opts.color ?? 'auto',
            from: below,
            rot: opts.rot
        }, `${kind} at (${x}, ${y}, ${z})`);
    }
    put(kind, x, z, opts = {}) {
        return this.block(kind, x, this.onTerrain(x, z), z, opts);
    }
    stack(kind, x, z, opts = {}) {
        const { floors = 1, w = 1, d = 1 } = opts;
        for(let dz = 0; dz < d; dz++){
            for(let dx = 0; dx < w; dx++){
                const first = opts.color ?? 'auto';
                const base = this.onTerrain(x + dx, z + dz);
                for(let f = 0; f < floors; f++){
                    const color = first === 'auto' && (dx > 0 || dz > 0) ? this.colorAt(x, z) : first;
                    this.block(kind, x + dx, base + f, z + dz, {
                        color,
                        rot: opts.rot
                    });
                }
            }
        }
        return this;
    }
    house(x, z, opts = {}) {
        return this.stack('house', x, z, opts);
    }
    tower(x, z, opts = {}) {
        return this.stack('tower', x, z, {
            floors: 3,
            ...opts
        });
    }
    auto(x, z, opts = {}) {
        return this.stack('auto', x, z, opts);
    }
    fill(kind, x0, z0, x1, z1, opts = {}) {
        const xa = Math.min(x0, x1), za = Math.min(z0, z1);
        return this.stack(kind, xa, za, {
            ...opts,
            w: Math.abs(x1 - x0) + 1,
            d: Math.abs(z1 - z0) + 1
        });
    }
    colorAt(x, z) {
        for(let y = SIZE_Y - 1; y >= 0; y--){
            const b = this.world.blocks.get(key(x, y, z));
            if (b) return b.color;
        }
        return 'auto';
    }
    floor(kind, x0, z0, x1 = x0, z1 = z0) {
        for(let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++){
            for(let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++){
                this.edit({
                    type: 'placeFloor',
                    cell: key(x, this.floorLevel(x, z), z),
                    floor: kind
                }, `${kind} at (${x}, ${z})`);
            }
        }
        return this;
    }
    path(...args) {
        if (typeof args[0] === 'number') {
            const [x0, z0, x1, z1] = args;
            return this.floor('path', x0, z0, x1 ?? x0, z1 ?? z0);
        }
        const points = args;
        const done = new Set();
        const lay = (x, z)=>{
            if (done.has(x + z * 128)) return;
            done.add(x + z * 128);
            this.floor('path', x, z);
        };
        for(let i = 0; i < points.length; i++){
            const [x, z] = points[i];
            if (i === 0) {
                lay(x, z);
                continue;
            }
            let [px, pz] = points[i - 1];
            while(px !== x)lay(px += Math.sign(x - px), pz);
            while(pz !== z)lay(px, pz += Math.sign(z - pz));
        }
        return this;
    }
    plaza(x0, z0, x1 = x0, z1 = z0) {
        return this.floor('plaza', x0, z0, x1, z1);
    }
    garden(x0, z0, x1 = x0, z1 = z0) {
        return this.floor('garden', x0, z0, x1, z1);
    }
    edgeAt(x, z, side, y = this.onTerrain(x, z)) {
        if (side === 'E') return edgeKey(x, y, z, 'E');
        if (side === 'S') return edgeKey(x, y, z, 'S');
        if (side === 'W') return edgeKey(x - 1, y, z, 'E');
        return edgeKey(x, y, z - 1, 'S');
    }
    fenceEdge(x, z, side, kind = 'fence', y) {
        return this.edit({
            type: 'placeEdge',
            edge: this.edgeAt(x, z, side, y),
            kind
        }, `${kind} edge ${side} of (${x}, ${z})`);
    }
    wallEdge(x, z, side, y) {
        return this.fenceEdge(x, z, side, 'wall', y);
    }
    fenceAround(x0, z0, x1, z1, kind = 'fence') {
        const xa = Math.min(x0, x1), xb = Math.max(x0, x1), za = Math.min(z0, z1), zb = Math.max(z0, z1);
        for(let x = xa; x <= xb; x++)this.fenceEdge(x, za, 'N', kind).fenceEdge(x, zb, 'S', kind);
        for(let z = za; z <= zb; z++)this.fenceEdge(xa, z, 'W', kind).fenceEdge(xb, z, 'E', kind);
        return this;
    }
    erase(x, y, z) {
        return this.edit({
            type: 'eraseBlock',
            cell: key(x, y, z)
        }, `erase (${x}, ${y}, ${z})`);
    }
    eraseFloor(x, z, y = this.floorLevel(x, z)) {
        return this.edit({
            type: 'eraseFloor',
            cell: key(x, y, z)
        }, `erase floor (${x}, ${z})`);
    }
    setKind(x, y, z, kind) {
        return this.edit({
            type: 'setKind',
            cell: key(x, y, z),
            kind
        }, `set kind (${x}, ${y}, ${z})`);
    }
    paint(x, y, z, color) {
        return this.edit({
            type: 'paint',
            cell: key(x, y, z),
            color
        }, `paint (${x}, ${y}, ${z})`);
    }
}
