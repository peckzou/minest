import { neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { courtyards } from '../../resolve/facts/courtyards.fact.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { standable } from '../../resolve/facts/lib.js';
import { DRESSING } from '../../style/dressing.js';
import { edgePos } from './clearways.fact.js';
import { lucky } from './lib.js';
const RULE = 'D10.creepers';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 900,
    about: 'Reads: facades (a garden or a courtyard in front), door features, roles, occupancy. Claims: the wall bay it climbs.',
    find ({ facts, plan, seed }) {
        const yards = courtyards(facts);
        const doors = new Set();
        for (const f of plan.features)if (f.type === 'door' && f.cell !== undefined && f.dir !== undefined) doors.add(f.cell * 4 + f.dir);
        const out = [];
        for (const fc of facades(facts).list){
            if (fc.kind !== 'house' || fc.storey !== 1 || fc.drop !== 0 || doors.has(fc.cell * 4 + fc.dir)) continue;
            const outside = neighbor(fc.cell, fc.dir);
            if (outside === NO_CELL || facts.kinds.has(outside) || !standable(facts, outside)) continue;
            const garden = fc.garden !== undefined && fc.garden <= 2;
            const cliffHouse = plan.roles.get(fc.structure)?.role === 'cliff-house';
            if (!garden && !yards.byCell.has(outside) && !cliffHouse) continue;
            if (!lucky(seed, RULE, fc.cell, fc.dir, DRESSING.creeper)) continue;
            const up = fc.cell + (1 << 12);
            const storeys = facts.structureAt.get(up) === fc.structure && !facts.kinds.has(outside + (1 << 12)) ? 2 : 1;
            out.push({
                anchor: outside,
                structure: fc.structure,
                key: fc.dir,
                data: {
                    dir: fc.dir,
                    storeys
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.custom(RULE, c.anchor, c.data.dir)
        ],
    apply (c, out, ctx) {
        const back = opposite(c.data.dir);
        out.prop({
            type: 'creeper',
            at: {
                cell: c.anchor,
                pos: edgePos(back),
                face: c.data.dir
            },
            params: {
                storeys: c.data.storeys,
                look: hash(ctx.seed, RULE, c.anchor, c.data.dir) % 1000,
                face: c.data.dir
            }
        });
    }
});
