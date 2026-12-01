import { CELL_H, columnIndex, edgeOf, key, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Y, SIZE_Z } from '../core/grid.js';
const SOLID_KINDS = new Set([
    'house',
    'tower',
    'lighthouse',
    'marble',
    'pillar',
    'windmill',
    'dock',
    'fence',
    'wall',
    'arch'
]);
const ROOF_RISE = {
    house: 1.0,
    tower: 1.55,
    lighthouse: 1.3,
    windmill: 1.1
};
const SHEET = 0.07;
const SHEET_TALL = 0.95;
export function createSolidMap(shape, dressing) {
    const { world, terrain, kinds } = shape;
    const N = SIZE_X * SIZE_Z;
    const SOLID = 1, OPEN = 2, VIEW = 4;
    const cells = new Uint8Array(N * SIZE_Y);
    const roofs = Array.from({
        length: N
    }, ()=>[]);
    const posts = Array.from({
        length: N
    }, ()=>[]);
    const col = (x, z)=>x + z * SIZE_X;
    const inMap = (x, z)=>x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z;
    const gateCells = new Set();
    const gateEdges = new Set();
    const openArches = new Map();
    for (const f of shape.features){
        if (f.type === 'gate') {
            if (f.cell !== undefined) gateCells.add(f.cell);
            if (f.edge !== undefined) gateEdges.add(f.edge);
        } else if (f.type === 'arch-opening' && f.cell !== undefined) {
            openArches.set(f.cell, (openArches.get(f.cell) ?? 0) | (f.dir === undefined ? 3 : (f.dir & 1) === 0 ? 1 : 2));
        }
    }
    let top = SEA_Y;
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const h = terrain.height[columnIndex(x, z)];
            if (h > 0) {
                const at = col(x, z) * SIZE_Y;
                for(let y = 0; y < Math.min(h, SIZE_Y); y++)cells[at + y] |= SOLID;
                top = Math.max(top, h * CELL_H);
            }
        }
    }
    for (const [c, k] of kinds){
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        if (!inMap(x, z) || y >= SIZE_Y) continue;
        const at = col(x, z) * SIZE_Y + y;
        if (k === 'tree') {
            cells[at] |= VIEW;
            if (y + 1 < SIZE_Y) cells[at + 1] |= VIEW;
        } else if (k === 'fountain' || k === 'stall') cells[at] |= VIEW;
        if (!SOLID_KINDS.has(k) || gateCells.has(c)) continue;
        cells[at] |= SOLID;
        if (k === 'arch' && openArches.has(c)) cells[at] |= OPEN;
        top = Math.max(top, (y + 1) * CELL_H);
    }
    for (const [c, k] of kinds){
        const rise = ROOF_RISE[k];
        if (rise === undefined) continue;
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        if (!inMap(x, z) || kinds.get(key(x, y + 1, z)) === k) continue;
        const from = (y + 1) * CELL_H;
        roofs[col(x, z)].push([
            from,
            from + rise
        ]);
        top = Math.max(top, from + rise);
    }
    const FLAT = /tuft|beach-find|worn-track|dirt-trail|reeds|lily|creeper|doorstep|bunting|line|laundry/;
    const SLOT = {
        c: [
            0.5,
            0.5
        ],
        n: [
            0.5,
            0.1
        ],
        e: [
            0.9,
            0.5
        ],
        s: [
            0.5,
            0.9
        ],
        w: [
            0.1,
            0.5
        ],
        ne: [
            0.9,
            0.1
        ],
        se: [
            0.9,
            0.9
        ],
        sw: [
            0.1,
            0.9
        ],
        nw: [
            0.1,
            0.1
        ]
    };
    for (const pr of dressing?.props ?? []){
        if (!('cell' in pr.at) || FLAT.test(pr.type)) continue;
        const c = pr.at.cell, x = keyX(c), z = keyZ(c);
        const at = SLOT[pr.at.pos];
        if (!inMap(x, z) || !at) continue;
        const wide = /parasol|umbrella|table|cafe|awning|canopy|kiosk|cart|market|stall|tent|terrace-set/.test(pr.type);
        posts[col(x, z)].push({
            x: x + at[0],
            z: z + at[1],
            r: wide ? 0.5 : 0.16,
            level: keyY(c)
        });
    }
    const hard = (i, level)=>level >= 0 && level < SIZE_Y && (cells[i * SIZE_Y + level] & (SOLID | OPEN)) === SOLID;
    const archSide = (c, d)=>{
        const axes = openArches.get(c);
        if (axes === undefined || kinds.get(c) !== 'arch') return false;
        return (axes & ((d & 1) === 0 ? 1 : 2)) === 0;
    };
    const sheet = (c, d)=>{
        const e = edgeOf(c, d);
        return e >= 0 && world.edges.has(e) && !gateEdges.has(e);
    };
    const map = {
        top,
        inside (x, y, z) {
            if (y < SEA_Y) return true;
            const cx = Math.floor(x), cz = Math.floor(z);
            if (!inMap(cx, cz)) return false;
            return hard(col(cx, cz), Math.floor(y / CELL_H));
        },
        hidden (x, y, z) {
            if (map.inside(x, y, z)) return true;
            const cx = Math.floor(x), cz = Math.floor(z), level = Math.floor(y / CELL_H);
            if (!inMap(cx, cz) || level < 0 || level >= SIZE_Y) return false;
            const i = col(cx, cz);
            if ((cells[i * SIZE_Y + level] & VIEW) !== 0) return true;
            for (const [from, to] of roofs[i])if (y >= from && y < to) return true;
            const c = key(cx, level, cz);
            const fx = x - cx, fz = z - cz, fy = y / CELL_H - level;
            if (openArches.has(c) && kinds.get(c) === 'arch') {
                if (fy > 0.7) return true;
                if (archSide(c, 1) && fx > 0.82) return true;
                if (archSide(c, 3) && fx < 0.18) return true;
                if (archSide(c, 2) && fz > 0.82) return true;
                if (archSide(c, 0) && fz < 0.18) return true;
            }
            if (fy < SHEET_TALL) {
                if (fz < SHEET && sheet(c, 0)) return true;
                if (fx > 1 - SHEET && sheet(c, 1)) return true;
                if (fz > 1 - SHEET && sheet(c, 2)) return true;
                if (fx < SHEET && sheet(c, 3)) return true;
            }
            for (const q of posts[i])if (q.level === level && (q.r < 0.3 || fy > 0.66) && Math.hypot(x - q.x, z - q.z) < q.r) return true;
            return false;
        }
    };
    return map;
}
