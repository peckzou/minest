import { defineFact } from './api.js';
import { openWater } from './lib.js';
import { FloorRegionMemo, floorRegions } from './regions.js';
import { DIR4, keyX, keyZ } from '../../core/grid.js';
const memo = new FloorRegionMemo(1);
export const gardens = defineFact('gardens', (f)=>{
    memo.begin();
    const list = floorRegions(f, 'garden').map((r)=>memo.get(f, r, ()=>({
                ...r,
                byWater: r.cells.some((c)=>DIR4.some(([dx, dz])=>openWater(f, keyX(c) + dx, keyZ(c) + dz)))
            })));
    const byCell = new Map();
    for (const g of list)for (const c of g.cells)byCell.set(c, g);
    return {
        list,
        byId: new Map(list.map((g)=>[
                g.id,
                g
            ])),
        byCell
    };
});
