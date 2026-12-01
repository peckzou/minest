import { keyX, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { solid, standable } from '../../resolve/facts/lib.js';
import { STALL } from '../../style/props.js';
import { frontTag, goodsAt, goodsTag } from './ground-props.js';
import { stallDistToDock } from './stall-dock-distance.fact.js';
export function stallRole(f, cell) {
    if (stallDistToDock(f).at(keyX(cell), keyZ(cell)) <= STALL.dockReach) return 'fish-stall';
    if (f.world.floors.get(cell) === 'garden') return 'flower-stall';
    return 'market-stall';
}
function sideScore(f, cell, d) {
    const n = neighbor(cell, d);
    if (n === NO_CELL || solid(f, n)) return -9;
    if (!standable(f, n)) return -4;
    let score = 1;
    const floor = f.world.floors.get(n);
    if (floor === 'path' || floor === 'plaza') score += 4;
    else if (floor === 'garden') score += 1;
    if (f.kinds.has(n)) score -= 2;
    return score;
}
const PREFERENCE = [
    2,
    1,
    3,
    0
];
export function stallFront(f, cell) {
    let best = PREFERENCE[0];
    let bestScore = -Infinity;
    for (const d of PREFERENCE){
        const score = sideScore(f, cell, d);
        if (score > bestScore) {
            bestScore = score;
            best = d;
        }
    }
    return best;
}
export default defineRule({
    id: 'R-S01.stall',
    part: 'roles',
    tier: 1,
    priority: 3990,
    about: 'Reads: distance to the nearest dock, the floor in the cell, what stands on each side. Claims: the stall’s role. Tags its front side and a market stall’s goods.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'stall') continue;
            const cell = s.cells[0];
            const role = stallRole(facts, cell);
            out.push({
                anchor: cell,
                structure: s.id,
                data: {
                    role,
                    front: stallFront(facts, cell),
                    goods: role === 'market-stall' ? goodsAt(facts.seed, cell) : undefined
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, c.data.role);
        out.tag(c.structure, frontTag(c.data.front));
        if (c.data.goods) out.tag(c.structure, goodsTag(c.data.goods));
    }
});
