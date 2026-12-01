import { neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { alleys } from '../../resolve/facts/alleys.fact.js';
import { occupancy } from '../../resolve/facts/occupancy.fact.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { lucky } from './lib.js';
const RULE = 'D06.hanging-lanterns';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 940,
    about: 'Reads: arch-crown sockets of gateways, alleys, occupancy. Claims: the arch-crown socket, or the wall face a bracket is fixed to.',
    find ({ facts, plan, seed }) {
        const out = [];
        for (const s of socketsOfType(facts, 'arch-crown')){
            if (s.structure !== undefined && plan.roles.get(s.structure)?.role === 'gateway') out.push({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    socket: s.id
                }
            });
        }
        const occ = occupancy(facts);
        for (const alley of alleys(facts).list){
            const first = alley.cells[0];
            if (alley.length < 2 || !lucky(seed, RULE, first, alley.axis, DRESSING.alleyLantern)) continue;
            const mid = alley.cells[Math.floor((alley.length - 1) / 2)];
            const sides = alley.axis === 'x' ? [
                0,
                2
            ] : [
                3,
                1
            ];
            const start = hash(seed, RULE, 'side', first) % 2;
            for (const d of [
                sides[start],
                sides[1 - start]
            ]){
                const wall = neighbor(mid, d);
                if (wall === NO_CELL || occ.kindAt(wall) !== 'house') continue;
                out.push({
                    anchor: mid,
                    structure: occ.structure[wall],
                    key: alley.axis,
                    data: {
                        wall,
                        dir: opposite(d)
                    }
                });
                break;
            }
        }
        return out;
    },
    claims: (c)=>[
            'socket' in c.data ? slot.socket(c.data.socket) : slot.custom(RULE, c.data.wall, c.data.dir)
        ],
    apply (c, out) {
        const d = c.data;
        if ('socket' in d) {
            const lamp = out.prop({
                type: 'hanging-lantern',
                at: {
                    socket: d.socket
                }
            });
            out.socket({
                type: 'lamp-head',
                owner: lamp,
                cell: c.anchor,
                structure: c.structure
            });
        } else {
            const mount = out.socket({
                type: 'wall-mount',
                cell: d.wall,
                dir: d.dir,
                structure: c.structure
            });
            const lamp = out.prop({
                type: 'hanging-lantern',
                variant: 'bracket',
                at: {
                    socket: mount
                }
            });
            out.socket({
                type: 'lamp-head',
                owner: lamp,
                cell: c.anchor,
                structure: c.structure
            });
        }
    }
});
