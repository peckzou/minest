import { columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ, opposite, turn } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { MAT } from '../../core/world.js';
import { defineFact } from '../../resolve/facts/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { DRESSING } from '../../style/dressing.js';
import { TERRAIN } from '../../style/terrain.js';
export const WALL_END = {
    on: 0,
    pier: 1,
    outHalf: 2,
    inHalf: 3,
    outFull: 4,
    inFull: 5
};
export const wallRight = (dir)=>turn(opposite(dir), 3);
function heightAt(f, x, z) {
    return inColumnBounds(x, z) ? f.terrain.height[columnIndex(x, z)] : 0;
}
function mustSquare(f, x, z, level) {
    if (!inColumnBounds(x, z)) return false;
    const here = heightAt(f, x, z);
    const w = f.world;
    if (here === level) return w.blocks.has(key(x, level, z)) || w.floors.has(key(x, level, z));
    if (here < level) {
        for(let y = here; y < level; y++)if (w.blocks.has(key(x, y, z))) return true;
    }
    return false;
}
export function terraceRadius(f, vx, vz, level) {
    if (mustSquare(f, vx - 1, vz - 1, level) || mustSquare(f, vx, vz - 1, level) || mustSquare(f, vx - 1, vz, level) || mustSquare(f, vx, vz, level)) {
        return Math.min(TERRAIN.radiusBuilt, TERRAIN.radius);
    }
    return Math.min(0.5, Math.max(0.05, TERRAIN.radius - TERRAIN.radiusVary * rand(f.terrain.seed, 'r', vx, vz)));
}
export const bankWalls = defineFact('bankWalls', (f)=>{
    const floors = f.world.floors;
    const paved = (c)=>{
        const k = floors.get(c);
        return k === 'path' || k === 'plaza';
    };
    const steps = new Set();
    for (const ft of f.shape.features){
        if (ft.type === 'terrain-steps' && ft.cell !== undefined && ft.dir !== undefined) steps.add(ft.cell * 4 + ft.dir);
    }
    const maxRise = DRESSING.wallMaxRise;
    const index = new Map();
    const wanted = (low, dir)=>{
        const x = keyX(low), yl = keyY(low), z = keyZ(low);
        if (yl < 1 || heightAt(f, x, z) !== yl) return 0;
        const hx = x + DIR4[dir][0], hz = z + DIR4[dir][1];
        if (!inColumnBounds(hx, hz)) return 0;
        const yh = heightAt(f, hx, hz);
        const rise = yh - yl;
        if (rise < 1 || rise > maxRise) return 0;
        if (f.terrain.material[columnIndex(hx, hz)] === MAT.sand) return 0;
        if (f.kinds.has(low) || steps.has(low * 4 + dir)) return 0;
        if (paved(low)) return rise;
        const top = key(hx, yh, hz);
        if (!paved(top)) return 0;
        if (floors.get(top) === 'plaza') return rise;
        const [ax, az] = DIR4[(dir + 1) % 4];
        return paved(key(hx + ax, yh, hz + az)) || paved(key(hx - ax, yh, hz - az)) ? rise : 0;
    };
    const lows = new Set();
    for (const [c, k] of floors){
        if (k !== 'path' && k !== 'plaza') continue;
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        if (heightAt(f, x, z) !== y) continue;
        lows.add(c);
        for (const d of DIRS){
            const nx = x + DIR4[d][0], nz = z + DIR4[d][1];
            const h = heightAt(f, nx, nz);
            if (h >= 1 && h < y) lows.add(key(nx, h, nz));
        }
    }
    const list = [];
    for (const low of [
        ...lows
    ].sort((a, b)=>a - b)){
        const x = keyX(low), yl = keyY(low), z = keyZ(low);
        for (const dir of DIRS){
            const rise = wanted(low, dir);
            if (!rise) continue;
            const yh = yl + rise;
            const [dx, dz] = DIR4[dir];
            const end = (t)=>{
                const [tx, tz] = DIR4[t];
                const vx = x + (dx > 0 || tx > 0 ? 1 : 0), vz = z + (dz > 0 || tz > 0 ? 1 : 0);
                const r = terraceRadius(f, vx, vz, yh);
                const hl = heightAt(f, x + tx, z + tz), hh = heightAt(f, x + dx + tx, z + dz + tz);
                const mixed = (h)=>h > yl && h < yh;
                if (mixed(hl) || mixed(hh)) return {
                    code: WALL_END.pier,
                    r
                };
                const inL = hl >= yh, inH = hh >= yh;
                if (inH && !inL) {
                    const next = key(x + tx, yl, z + tz);
                    return {
                        code: heightAt(f, x + tx, z + tz) === yl && wanted(next, dir) === rise ? WALL_END.on : WALL_END.pier,
                        r
                    };
                }
                if (!inH && !inL) {
                    const round = key(x + dx + tx, heightAt(f, x + dx + tx, z + dz + tz), z + dz + tz);
                    const meets = heightAt(f, x + dx + tx, z + dz + tz) === yl && wanted(round, opposite(t)) === rise;
                    return {
                        code: meets ? WALL_END.outHalf : WALL_END.outFull,
                        r
                    };
                }
                if (inH && inL) {
                    return {
                        code: wanted(low, t) === rise ? WALL_END.inHalf : WALL_END.inFull,
                        r
                    };
                }
                return {
                    code: WALL_END.pier,
                    r
                };
            };
            const right = wallRight(dir);
            const a = end(opposite(right)), b = end(right);
            const wall = {
                low,
                dir,
                rise,
                from: a.code,
                to: b.code,
                r0: a.r,
                r1: b.r
            };
            list.push(wall);
            index.set(low * 4 + dir, wall);
        }
    }
    return {
        list,
        at: (low, dir)=>index.get(low * 4 + dir),
        sides: (low)=>DIRS.filter((d)=>index.has(low * 4 + d))
    };
});
