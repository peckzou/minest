import { neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { wildGrass } from '../../resolve/facts/grass.fact.js';
import { leftovers } from '../../resolve/facts/leftovers.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { clearways, cornerPos, edgePos } from '../decoration/clearways.fact.js';
import { lucky } from '../decoration/lib.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer } from './plots.js';
import { townEdge } from './town-edge.fact.js';
const RULE = 'U06.town-edge';
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 940,
    about: 'Reads: townEdge (dead ends facing wild grass), facades, door features, wildGrass, landUse, clearways. Claims: the centre slot of each trail cell, the signpost’s slot, the slot of each woodpile and plot.',
    find ({ facts, seed, plan }) {
        const clear = clearways(facts);
        const out = [];
        const free = (c, pos)=>clear.free(c, pos);
        for (const e of townEdge(facts).list){
            const p = placer(free);
            const look = hash(seed, RULE, 'trail', e.end) % 1000;
            e.cells.forEach((cell, step)=>p.put({
                    type: 'dirt-trail',
                    cell,
                    pos: 'c',
                    face: 2,
                    params: {
                        dir: e.dir,
                        step,
                        steps: e.cells.length,
                        look: look + step
                    }
                }));
            const sides = [
                (e.dir + 1) % 4,
                (e.dir + 3) % 4
            ];
            const first = hash(seed, RULE, 'side', e.end) % 2;
            for (const side of [
                sides[first],
                sides[1 - first]
            ]){
                if (p.put({
                    type: 'signpost',
                    cell: e.end,
                    pos: cornerPos(e.dir, side),
                    face: opposite(e.dir),
                    params: {
                        arms: 2 + look % 2,
                        look
                    }
                })) break;
            }
            if (p.items.length) out.push({
                anchor: e.end,
                key: 'trail',
                data: p.items
            });
        }
        const grass = wildGrass(facts);
        const uses = landUse(facts);
        const left = leftovers(facts);
        const doors = new Set();
        for (const f of plan.features)if (f.type === 'door' && f.cell !== undefined && f.dir !== undefined) doors.add(f.cell * 4 + f.dir);
        const wild = (c)=>c !== NO_CELL && grass.has(c) && !uses.byCell.has(c) && !left.byCell.has(c);
        for (const fc of facades(facts).list){
            if (fc.kind !== 'house' || fc.storey !== 1 || fc.drop !== 0 || fc.faces !== 'ground') continue;
            if (fc.street !== undefined || fc.plaza !== undefined || fc.garden !== undefined || doors.has(fc.cell * 4 + fc.dir)) continue;
            const c1 = neighbor(fc.cell, fc.dir);
            const c2 = c1 === NO_CELL ? NO_CELL : neighbor(c1, fc.dir);
            const c3 = c2 === NO_CELL ? NO_CELL : neighbor(c2, fc.dir);
            if (!wild(c1) || !wild(c2) || !wild(c3)) continue;
            if (!lucky(seed, RULE, fc.cell, fc.dir, DRESSING.edgeYard)) continue;
            const p = placer(free);
            const look = hash(seed, RULE, 'yard', fc.cell, fc.dir) % 1000;
            const back = opposite(fc.dir);
            if (look % 2 === 0) p.put({
                type: 'woodpile',
                cell: c1,
                pos: edgePos(back),
                face: fc.dir,
                params: {
                    look
                }
            });
            else p.put({
                type: 'veg-patch',
                cell: c1,
                pos: 'c',
                face: 2,
                params: {
                    look
                }
            });
            if (p.items.length) out.push({
                anchor: fc.cell,
                structure: fc.structure,
                key: `wall${fc.dir}`,
                data: p.items
            });
        }
        return out;
    },
    claims: (c)=>claimsOf(c.data),
    apply: (c, out)=>emit(out, c.data)
});
