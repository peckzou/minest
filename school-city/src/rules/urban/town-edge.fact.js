import { neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { slot } from '../../resolve/engine/api.js';
import { defineFact } from '../../resolve/facts/api.js';
import { wildGrass } from '../../resolve/facts/grass.fact.js';
import { leftovers } from '../../resolve/facts/leftovers.fact.js';
import { edgeBetween } from '../../resolve/facts/lib.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { onGround } from '../decoration/lib.js';
import { landUse } from './land-use.fact.js';
export const townEdge = defineFact('townEdge', (f)=>{
    const grass = wildGrass(f);
    const uses = landUse(f);
    const left = leftovers(f);
    const claims = f.shape.claims;
    const list = [];
    for (const street of streets(f).list){
        if (street.length < 3) continue;
        for (const end of street.deadEnds){
            const links = street.links.get(end) ?? [];
            if (links.length !== 1 || !onGround(f, end)) continue;
            const dir = opposite(links[0].dir);
            const want = 2 + hash(f.seed, 'town-edge', end) % 2;
            const cells = [];
            let c = end;
            for(let k = 0; k < 3; k++){
                if (edgeBetween(f, c, dir)) break;
                c = neighbor(c, dir);
                if (c === NO_CELL || !grass.has(c) || uses.byCell.has(c) || left.byCell.has(c) || claims.has(slot.floor(c, 'c'))) break;
                cells.push(c);
            }
            if (cells.length === 3) list.push({
                end,
                dir,
                cells: cells.slice(0, want)
            });
        }
    }
    return {
        list,
        byEnd: new Map(list.map((e)=>[
                e.end,
                e
            ]))
    };
});
