import { columnIndex, key, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { FLOOR } from '../../style/ground.js';
export function largestSquareAt(cells) {
    let best = {
        x: 0,
        y: 0,
        z: 0,
        size: 0
    };
    const levels = [
        ...new Set(cells.map(keyY))
    ].sort((a, b)=>a - b);
    for (const y of levels){
        const has = new Uint8Array(SIZE_X * SIZE_Z);
        for (const c of cells)if (keyY(c) === y) has[columnIndex(keyX(c), keyZ(c))] = 1;
        const dp = new Uint8Array(SIZE_X * SIZE_Z);
        for(let z = 0; z < SIZE_Z; z++){
            for(let x = 0; x < SIZE_X; x++){
                const i = columnIndex(x, z);
                if (!has[i]) continue;
                const v = x > 0 && z > 0 ? 1 + Math.min(dp[i - 1], dp[i - SIZE_X], dp[i - 1 - SIZE_X]) : 1;
                dp[i] = v;
                if (v > best.size) best = {
                    x: x - v + 1,
                    y,
                    z: z - v + 1,
                    size: v
                };
            }
        }
    }
    return best;
}
export function pavingOf(cells, standsOn, fountains = []) {
    let motif = null;
    if (cells.length >= FLOOR.motifSquare * FLOOR.motifSquare) {
        const sq = largestSquareAt(cells);
        if (sq.size >= FLOOR.motifSquare) {
            const half = Math.floor((sq.size - 1) / 2);
            const cell = key(sq.x + half, sq.y, sq.z + half);
            const odd = sq.size % 2 === 1;
            motif = {
                cell,
                size: sq.size,
                variant: sq.size >= 7 && !(odd && standsOn(cell)) ? 'compass' : 'rings'
            };
            const placed = fountains.filter((f)=>keyY(f) === sq.y);
            if (placed.length > 0 && !placed.includes(cell)) {
                const cx = sq.x + (sq.size - 1) / 2, cz = sq.z + (sq.size - 1) / 2;
                const f = [
                    ...placed
                ].sort((a, b)=>Math.hypot(keyX(a) - cx, keyZ(a) - cz) - Math.hypot(keyX(b) - cx, keyZ(b) - cz) || a - b)[0];
                const has = new Set(cells);
                const fits = (h)=>{
                    for(let dz = -h; dz <= h; dz++)for(let dx = -h; dx <= h; dx++)if (!has.has(key(keyX(f) + dx, sq.y, keyZ(f) + dz))) return false;
                    return true;
                };
                let h = Math.floor((FLOOR.motifSquare - 1) / 2);
                if (!fits(h)) motif = null;
                else {
                    while(2 * (h + 1) + 1 <= sq.size && fits(h + 1))h++;
                    motif = {
                        cell: f,
                        size: 2 * h + 1,
                        variant: 'rings'
                    };
                }
            }
        }
    }
    return {
        border: cells.length >= 4,
        motif
    };
}
export default defineRule({
    id: 'J22.plaza-paving',
    part: 'joinery',
    tier: 2,
    priority: 780,
    about: 'Reads: plaza regions (area, largest square), blocks on the centre cell, fountains on the plaza. Emits: plaza-border and plaza-motif features.',
    find ({ facts }) {
        const out = [];
        for (const p of facts.structures.values()){
            if (p.kind !== 'plaza') continue;
            const paving = pavingOf(p.cells, (c)=>facts.kinds.has(c), p.cells.filter((c)=>facts.kinds.get(c) === 'fountain'));
            if (paving.border || paving.motif) out.push({
                anchor: p.cells[0],
                structure: p.id,
                data: paving
            });
        }
        return out;
    },
    apply (c, out) {
        if (c.data.border) out.feature({
            type: 'plaza-border',
            structure: c.structure,
            cell: c.anchor
        });
        const m = c.data.motif;
        if (m) out.feature({
            type: 'plaza-motif',
            structure: c.structure,
            cell: m.cell,
            variant: m.variant,
            params: {
                size: m.size
            }
        });
    }
});
