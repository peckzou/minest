import { DIR4, key, keyX, keyY, keyZ, SIZE_X, SIZE_Y, SIZE_Z } from '../../core/grid.js';
import { defineFact } from './api.js';
import { wildGrass } from './grass.fact.js';
import { DIRS, edgeBetween, ground } from './lib.js';
export const verges = defineFact('verges', (f)=>{
    const grass = wildGrass(f);
    const list = [];
    for (const c of grass.cells){
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        const dirs = [];
        const ids = new Set();
        let open = false;
        for (const d of DIRS){
            const nx = x + DIR4[d][0], nz = z + DIR4[d][1];
            for (const ny of [
                y,
                y + 1,
                y - 1
            ]){
                if (ny < 0 || ny >= SIZE_Y || nx < 0 || nx >= SIZE_X || nz < 0 || nz >= SIZE_Z) continue;
                const n = key(nx, ny, nz);
                if (f.world.floors.get(n) !== 'path') continue;
                if (ny !== y && ny !== ground(f, nx, nz)) continue;
                dirs.push(d);
                ids.add(f.floorAt.get(n));
                if (!edgeBetween(f, c, d)) open = true;
                break;
            }
        }
        if (dirs.length) list.push({
            cell: c,
            dirs,
            streets: [
                ...ids
            ].sort((a, b)=>a - b),
            fenced: !open
        });
    }
    return {
        list,
        byCell: new Map(list.map((v)=>[
                v.cell,
                v
            ]))
    };
});
