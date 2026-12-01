import { defineFact } from './api.js';
import { floorRegions } from './regions.js';
export const plazas = defineFact('plazas', (f)=>{
    const list = floorRegions(f, 'plaza').map((r)=>({
            ...r,
            square: r.largestSquare >= 3
        }));
    const byCell = new Map();
    for (const p of list)for (const c of p.cells)byCell.set(c, p);
    return {
        list,
        byId: new Map(list.map((p)=>[
                p.id,
                p
            ])),
        byCell
    };
});
