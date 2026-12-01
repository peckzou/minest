import { DIR4, key, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineFact } from './api.js';
import { wildGrass } from './grass.fact.js';
import { DIRS, edgeBetween, ground } from './lib.js';
export const leftovers = defineFact('leftovers', (f)=>{
    const grass = wildGrass(f);
    const list = [];
    const byCell = new Map();
    const seen = new Set();
    for (const start of grass.cells){
        if (seen.has(start)) continue;
        const cells = [];
        const bounds = new Set();
        const streets = new Set();
        const plazas = new Set();
        const structures = new Set();
        let open = false;
        const stack = [
            start
        ];
        seen.add(start);
        while(stack.length){
            const c = stack.pop();
            cells.push(c);
            const x = keyX(c), y = keyY(c), z = keyZ(c);
            for (const d of DIRS){
                const nx = x + DIR4[d][0], nz = z + DIR4[d][1];
                if (nx < 0 || nx >= SIZE_X || nz < 0 || nz >= SIZE_Z) {
                    open = true;
                    continue;
                }
                const edge = edgeBetween(f, c, d);
                if (edge) {
                    bounds.add(edge);
                    continue;
                }
                const same = key(nx, y, nz);
                const sameKind = f.kinds.get(same);
                if (sameKind !== undefined) {
                    bounds.add(sameKind === 'fence' || sameKind === 'wall' ? sameKind : 'structure');
                    structures.add(f.structureAt.get(same));
                    continue;
                }
                const nh = ground(f, nx, nz);
                if (nh === 0) {
                    bounds.add('water');
                    continue;
                }
                if (Math.abs(nh - y) >= 2) {
                    bounds.add('cliff');
                    continue;
                }
                const g = key(nx, nh, nz);
                if (grass.has(g)) {
                    if (!seen.has(g)) {
                        seen.add(g);
                        stack.push(g);
                    }
                    continue;
                }
                const k = f.kinds.get(g);
                if (k !== undefined) {
                    bounds.add(k === 'fence' || k === 'wall' ? k : 'structure');
                    structures.add(f.structureAt.get(g));
                    continue;
                }
                const floor = f.world.floors.get(g);
                if (floor) {
                    bounds.add('floor');
                    if (floor === 'path') streets.add(f.floorAt.get(g));
                    if (floor === 'plaza') plazas.add(f.floorAt.get(g));
                    continue;
                }
                open = true;
            }
        }
        if (open) continue;
        cells.sort((a, b)=>a - b);
        const asc = (a, b)=>a - b;
        const patch = {
            cells,
            area: cells.length,
            bounds,
            streets: [
                ...streets
            ].sort(asc),
            plazas: [
                ...plazas
            ].sort(asc),
            structures: [
                ...structures
            ].sort(asc)
        };
        list.push(patch);
        for (const c of cells)byCell.set(c, patch);
    }
    return {
        list,
        byCell
    };
});
