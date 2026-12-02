import { below, keyY, neighbor, NO_CELL, opposite } from '../core/grid.js';
import { KINDS } from '../core/kinds.js';
import { insideTerrain } from '../world/world.js';
export function resolveSupports(w, t, kinds) {
    const solid = (c)=>{
        if (c === NO_CELL) return false;
        if (insideTerrain(t, c)) return true;
        const k = kinds.get(c);
        return k !== undefined && KINDS[k].solid;
    };
    const out = [];
    const pillars = new Map();
    const cells = [
        ...kinds.keys()
    ].sort((a, b)=>a - b);
    for (const cell of cells){
        const kind = kinds.get(cell);
        const y = keyY(cell);
        const under = below(cell);
        if (solid(under)) continue;
        if (kind === 'windmill' && under !== NO_CELL && kinds.get(under) === 'windmill') continue;
        if (kind === 'dock' && y === 0) continue;
        if (kind === 'arch') continue;
        let against = -1;
        for(let d = 0; d < 4; d = d + 1){
            const n = neighbor(cell, d);
            if (n !== NO_CELL && solid(n) && (insideTerrain(t, n) || solid(below(n)))) {
                against = d;
                break;
            }
        }
        if (against !== -1) {
            out.push({
                type: 'bracket',
                carries: cell,
                bottomY: y,
                against
            });
            continue;
        }
        let bottomY = 0;
        let piece = false;
        for(let c = under; c !== NO_CELL; c = below(c)){
            if (solid(c)) {
                bottomY = keyY(c) + 1;
                break;
            }
            if (kinds.has(c)) piece = true;
        }
        const type = piece ? 'stilts' : KINDS[kind].solid ? 'pillar' : 'platform';
        const s = {
            type,
            carries: cell,
            bottomY
        };
        out.push(s);
        if (type === 'pillar' && y - bottomY >= 2) pillars.set(cell, s);
    }
    for (const [cell, s] of pillars){
        for (const d of [
            1,
            2
        ]){
            const n = neighbor(cell, d);
            const other = n === NO_CELL ? undefined : pillars.get(n);
            if (!other) continue;
            (s.arcadeTo ??= []).push(d);
            (other.arcadeTo ??= []).push(opposite(d));
        }
    }
    for (const s of pillars.values())s.arcadeTo?.sort((a, b)=>a - b);
    return out;
}
