import { above, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { DEPTH } from '../../style/depth.js';
import { roofOf } from '../joinery/houses.lib.js';
import { emit } from '../urban/plots.js';
import { clearways } from './clearways.fact.js';
import { lucky } from './lib.js';
const RULE = 'D28.terrace-furniture';
const SETS = [
    'parasol',
    'lounger',
    'pots'
];
const CORNERS = [
    'se',
    'ne',
    'sw',
    'nw'
];
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 720,
    about: 'Reads: roof regions with a flat roof feature (terraces), hatches, floors, clearways. Claims: the slot each parasol, deck chair or cluster of pots stands on.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const hatches = new Set();
        for (const f of plan.features)if (f.type === 'door' && f.variant === 'hatch' && f.cell !== undefined) hatches.add(f.cell);
        const out = [];
        for (const regions of roofRegions(facts).byStructure.values()){
            for (const region of regions){
                if (facts.structures.get(region.structure)?.kind !== 'house' || roofOf(plan, region)?.variant !== 'flat') continue;
                const tops = region.cells.map((c)=>above(c)).filter((c)=>c !== NO_CELL && !facts.world.floors.has(c) && !hatches.has(c) && !facts.kinds.has(c));
                if (!tops.length) continue;
                const first = tops[0];
                if (!lucky(seed, RULE, first, 'terrace', DEPTH.terrace)) continue;
                const order = [
                    ...tops
                ].sort((a, b)=>hash(seed, RULE, a) - hash(seed, RULE, b) || a - b);
                const color = hash(seed, RULE, 'colour', first) % 5;
                let k = 0;
                for (const c of order){
                    if (k >= SETS.length) break;
                    const set = SETS[k];
                    const pos = set === 'pots' ? CORNERS.find((p)=>clear.free(c, p)) : clear.free(c, 'c') && !clear.doorFronts.has(c) ? 'c' : undefined;
                    if (!pos) continue;
                    out.push({
                        anchor: c,
                        structure: region.structure,
                        key: set,
                        data: {
                            type: 'terrace-set',
                            variant: set,
                            cell: c,
                            pos,
                            params: {
                                color,
                                look: hash(seed, RULE, 'look', c) % 1000
                            }
                        }
                    });
                    k++;
                }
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
