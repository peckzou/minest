import { DIR4, keyX, keyZ, NO_CELL, opposite } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { openWater } from '../../resolve/facts/lib.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { onGround } from '../decoration/lib.js';
export const FORD_GAP = 2;
const BRIDGE_CLEAR = 2;
export const fords = defineFact('fords', (f)=>{
    const ends = new Map();
    for (const s of streets(f).list){
        for (const e of s.deadEnds){
            const links = s.links.get(e) ?? [];
            if (links.length === 1 && onGround(f, e)) ends.set(e, opposite(links[0].dir));
        }
    }
    const arches = [];
    for (const [c, k] of f.kinds)if (k === 'arch') arches.push([
        keyX(c),
        keyZ(c)
    ]);
    const list = [];
    for (const [e, d] of [
        ...ends
    ].sort((a, b)=>a[0] - b[0])){
        if (d !== 1 && d !== 2) continue;
        const [dx, dz] = DIR4[d];
        const water = [];
        let far = NO_CELL;
        for(let k = 1; k <= FORD_GAP + 1; k++){
            const x = keyX(e) + dx * k, z = keyZ(e) + dz * k;
            if (openWater(f, x, z)) {
                water.push([
                    x,
                    z
                ]);
                continue;
            }
            for (const [o, od] of ends)if (keyX(o) === x && keyZ(o) === z && od === opposite(d)) far = o;
            break;
        }
        if (far === NO_CELL || water.length < 1 || water.length > FORD_GAP) continue;
        if (arches.some(([ax, az])=>water.some(([wx, wz])=>Math.abs(ax - wx) + Math.abs(az - wz) <= BRIDGE_CLEAR))) continue;
        list.push({
            from: e,
            to: far,
            dir: d,
            water
        });
    }
    return {
        list,
        ends: new Set(list.flatMap((x)=>[
                x.from,
                x.to
            ]))
    };
});
