import { above, DIR4, key, keyX, keyZ, opposite } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { SIDE_POS } from './dock-shape.js';
import { shedOf, yardShape } from './shipyard-shape.js';
export default defineRule({
    id: 'R-D05.shipyard',
    part: 'roles',
    tier: 2,
    priority: 4993,
    about: 'Reads: dock cells, the terrain and blocks beside them, warehouse and barn roles. Claims: the dock’s role, the slip’s deck, the side decks’ seaward slots, the beach slot at the slip’s head. Emits: slipway (way, side).',
    find ({ facts, plan }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'dock') continue;
            const yard = yardShape(facts, s.cells);
            if (yard && shedOf(plan, yard) !== null) out.push({
                anchor: yard.slip[0],
                structure: s.id,
                data: yard
            });
        }
        return out;
    },
    claims (c) {
        const y = c.data;
        const out = [];
        for (const cell of y.slip)out.push(...slot.cell(above(cell)));
        const sea = SIDE_POS[y.seaward];
        for (const side of [
            y.left,
            y.right
        ])out.push(slot.floor(above(side[side.length - 1]), sea));
        const head = y.slip[0];
        const [lx, lz] = DIR4[opposite(y.seaward)];
        out.push(slot.floor(key(keyX(head) + lx, 1, keyZ(head) + lz), sea));
        return out;
    },
    apply (c, out) {
        const structure = c.structure;
        const y = c.data;
        out.role(structure, 'shipyard');
        const n = y.slip.length;
        y.slip.forEach((cell, i)=>out.feature({
                type: 'slipway',
                variant: 'way',
                structure,
                cell,
                dir: y.seaward,
                params: {
                    i,
                    n
                }
            }));
        for (const side of [
            y.left,
            y.right
        ])out.feature({
            type: 'slipway',
            variant: 'side',
            structure,
            cell: side[side.length - 1],
            dir: y.seaward
        });
    }
});
