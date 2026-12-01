import { keyX, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { gardens } from '../../resolve/facts/gardens.fact.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { occupancy } from '../../resolve/facts/occupancy.fact.js';
import { DEPTH } from '../../style/depth.js';
import { landUse } from '../urban/land-use.fact.js';
import { emit } from '../urban/plots.js';
import { clearways, edgePos } from './clearways.fact.js';
import { lucky } from './lib.js';
const RULE = 'D18.garden-things';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 820,
    about: 'Reads: gardens and their roles, landUse, clearways, house walls beside gardens. Claims: the slot each scarecrow, hive, barrow or trellis stands on.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const uses = landUse(facts);
        const occ = occupancy(facts);
        const out = [];
        for (const g of gardens(facts).list){
            const role = plan.roles.get(g.id)?.role;
            const first = g.cells[0];
            const inside = new Set(g.cells);
            const look = (k)=>hash(seed, RULE, k, first) % 1000;
            const outside = [];
            for (const c of g.edgeCells){
                for (const d of DIRS){
                    const n = neighbor(c, d);
                    if (n === NO_CELL || inside.has(n) || facts.world.floors.has(n) || uses.byCell.has(n)) continue;
                    if (!clear.free(n, edgePos(opposite(d)))) continue;
                    outside.push({
                        cell: n,
                        d: opposite(d)
                    });
                }
            }
            outside.sort((a, b)=>hash(seed, RULE, a.cell, a.d) - hash(seed, RULE, b.cell, b.d) || a.cell - b.cell);
            const add = (key, p)=>{
                out.push({
                    anchor: first,
                    key,
                    data: p
                });
            };
            if (role === 'kitchen-garden' && g.cells.length >= 6) {
                const mx = g.cells.reduce((a, c)=>a + keyX(c), 0) / g.cells.length, mz = g.cells.reduce((a, c)=>a + keyZ(c), 0) / g.cells.length;
                const mid = [
                    ...g.cells
                ].sort((a, b)=>Math.hypot(keyX(a) - mx, keyZ(a) - mz) - Math.hypot(keyX(b) - mx, keyZ(b) - mz) || a - b).find((c)=>clear.free(c, 'c'));
                if (mid !== undefined) add('scarecrow', {
                    type: 'scarecrow',
                    cell: mid,
                    pos: 'c',
                    params: {
                        look: look('s')
                    }
                });
            }
            const spot = outside[0];
            if (spot && (role === 'flower-garden' || role === 'herb-garden') && lucky(seed, RULE, first, 'hives', DEPTH.beehives)) {
                add('hives', {
                    type: 'beehive',
                    cell: spot.cell,
                    pos: edgePos(spot.d),
                    face: opposite(spot.d),
                    params: {
                        look: look('h')
                    }
                });
            }
            if (spot && role === 'kitchen-garden' && lucky(seed, RULE, first, 'barrow', DEPTH.wheelbarrow)) {
                add('barrow', {
                    type: 'wheelbarrow',
                    cell: spot.cell,
                    pos: edgePos(spot.d),
                    params: {
                        look: look('b')
                    }
                });
            }
            if (role !== 'reed-bed' && role !== 'wheat-field' && lucky(seed, RULE, first, 'trellis', DEPTH.trellis)) {
                let wall = null;
                for (const c of g.edgeCells){
                    for (const d of DIRS){
                        const n = neighbor(c, d);
                        if (n !== NO_CELL && occ.kindAt(n) === 'house' && clear.free(c, edgePos(d)) && !clear.doorFronts.has(c)) {
                            wall = {
                                cell: c,
                                d
                            };
                            break;
                        }
                    }
                    if (wall) break;
                }
                if (wall) add('trellis', {
                    type: 'trellis',
                    cell: wall.cell,
                    pos: edgePos(wall.d),
                    face: opposite(wall.d),
                    params: {
                        look: look('t'),
                        face: opposite(wall.d)
                    }
                });
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.data.cell, c.data.pos)
        ],
    apply: (c, out)=>emit(out, [
            c.data
        ])
});
