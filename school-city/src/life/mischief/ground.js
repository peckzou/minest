import { CELL_H, columnIndex, key, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { ruinStage } from '../../world/damage.js';
const SOLID = new Set([
    'house',
    'tower',
    'lighthouse',
    'marble',
    'pillar',
    'windmill',
    'dock',
    'wall',
    'arch',
    'stairs',
    'stall',
    'fountain'
]);
const ROOF = {
    house: 0.55,
    tower: 0.7,
    lighthouse: 0.5,
    windmill: 0.5
};
export function createGround(shape, nav) {
    const N = SIZE_X * SIZE_Z;
    const land = new Float32Array(N);
    const spans = new Array(N).fill(null);
    for(let z = 0; z < SIZE_Z; z++)for(let x = 0; x < SIZE_X; x++)land[x + z * SIZE_X] = shape.terrain.height[columnIndex(x, z)] * CELL_H;
    for (const [c, k] of shape.kinds){
        if (!SOLID.has(k)) continue;
        if (nav?.nodeAt.has(c)) continue;
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        if (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z) continue;
        const stage = ruinStage(shape.world.blocks.get(c)?.ruin);
        const bottom = y * CELL_H;
        let top = bottom + CELL_H;
        if (stage >= 3) top = bottom + 0.2;
        else if (k === 'stairs') top = bottom + CELL_H * 0.5;
        else if (k === 'stall' || k === 'fountain') top = bottom + 0.45;
        let rise = 0;
        const r = ROOF[k];
        if (r !== undefined && stage < 2 && shape.kinds.get(key(x, y + 1, z)) !== k && !nav?.nodeAt.has(key(x, y + 1, z))) rise = r;
        const i = x + z * SIZE_X;
        (spans[i] ??= []).push([
            bottom,
            top,
            rise
        ]);
    }
    for (const l of spans)l?.sort((a, b)=>a[0] - b[0]);
    const roofAt = (x, z, rise)=>{
        if (rise === 0) return 0;
        const fx = x - Math.floor(x) - 0.5, fz = z - Math.floor(z) - 0.5;
        return rise * Math.max(0, 1 - 2 * Math.max(Math.abs(fx), Math.abs(fz)));
    };
    const inMap = (cx, cz)=>cx >= 0 && cz >= 0 && cx < SIZE_X && cz < SIZE_Z;
    const ground = {
        surface (x, z, below, out = {
            h: 0,
            water: false,
            roof: false
        }) {
            const cx = Math.floor(x), cz = Math.floor(z);
            out.h = SEA_Y;
            out.water = true;
            out.roof = false;
            if (!inMap(cx, cz)) return out;
            const i = cx + cz * SIZE_X;
            const t = land[i];
            if (t > 0 && t <= below + 1e-3) {
                out.h = t;
                out.water = false;
            } else if (t > 0) {
                out.h = t;
                out.water = false;
            }
            const list = spans[i];
            if (list) {
                for (const s of list){
                    const top = s[1] + roofAt(x, z, s[2]);
                    if (top > below + 1e-3 || top < out.h) continue;
                    out.h = top;
                    out.water = false;
                    out.roof = s[2] > 0;
                }
            }
            return out;
        },
        blocked (x, y, z) {
            const cx = Math.floor(x), cz = Math.floor(z);
            if (!inMap(cx, cz)) return false;
            const i = cx + cz * SIZE_X;
            if (y < land[i]) return true;
            const list = spans[i];
            if (!list) return false;
            for (const s of list)if (y >= s[0] && y < s[1] + roofAt(x, z, s[2])) return true;
            return false;
        },
        freeAbove (x, y, z) {
            const cx = Math.floor(x), cz = Math.floor(z);
            if (!inMap(cx, cz)) return y;
            const i = cx + cz * SIZE_X;
            let h = Math.max(y, land[i]);
            const list = spans[i];
            if (list) {
                for (const s of list)if (h >= s[0] && h < s[1] + roofAt(x, z, s[2])) h = s[1] + roofAt(x, z, s[2]);
            }
            return h;
        },
        wet (x, z) {
            const cx = Math.floor(x), cz = Math.floor(z);
            if (!inMap(cx, cz)) return true;
            const i = cx + cz * SIZE_X;
            return land[i] <= 0 && !(spans[i]?.some((s)=>s[0] <= SEA_Y + 0.05) ?? false);
        }
    };
    return ground;
}
