import { DIR4_NAMES, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { cellInfo } from '../../resolve/facts/cell.fact.js';
import { facades } from '../../resolve/facts/facades.fact.js';
const CORNERS = {
    0: [
        'sw',
        'se',
        'nw',
        'ne'
    ],
    1: [
        'nw',
        'sw',
        'ne',
        'se'
    ],
    2: [
        'nw',
        'ne',
        'sw',
        'se'
    ],
    3: [
        'ne',
        'se',
        'nw',
        'sw'
    ]
};
export default defineRule({
    id: 'R-H99.role-props',
    part: 'decoration',
    tier: 2,
    priority: 895,
    about: 'Reads: house roles, main doors and their sockets, facades. Emits: role-prop props. Claims: the floor slots they stand on.',
    find (ctx) {
        const { plan, facts } = ctx;
        const info = cellInfo(facts);
        const all = facades(facts);
        const out = [];
        const free = (cell)=>cell !== NO_CELL && !facts.kinds.has(cell) && info.at(cell).standable;
        for (const [id, { role }] of plan.roles){
            if (role !== 'boathouse' && role !== 'inn' && role !== 'mill-house' && role !== 'lookout-cottage') continue;
            const door = (plan.featuresByStructure.get(id) ?? []).find((f)=>f.type === 'door' && f.params?.main === 1);
            if (!door || door.cell === undefined || door.dir === undefined) continue;
            const dir = door.dir;
            const socket = (plan.socketsByOwner.get(door.id) ?? []).find((s)=>s.type === 'door');
            const front = neighbor(door.cell, dir);
            const steps = door.params?.steps ?? 0;
            const add = (variant, at, claim, params)=>{
                out.push({
                    anchor: door.cell,
                    structure: id,
                    key: variant,
                    data: {
                        variant,
                        at,
                        claim,
                        params
                    }
                });
            };
            const open = (cell)=>free(cell) && facts.world.floors.get(cell) !== 'garden';
            let yard = steps === 0 && open(front) ? {
                cell: front,
                dir
            } : null;
            if (!yard) {
                const other = (all.byStructure.get(id) ?? []).find((f)=>f.storey === 1 && f.drop === 0 && !f.touching && open(neighbor(f.cell, f.dir)));
                if (other) yard = {
                    cell: neighbor(other.cell, other.dir),
                    dir: other.dir
                };
            }
            const corner = (i)=>{
                const pos = CORNERS[yard.dir][i];
                return {
                    at: {
                        cell: yard.cell,
                        pos,
                        face: yard.dir
                    },
                    claim: slot.floor(yard.cell, pos)
                };
            };
            if (role === 'boathouse') {
                if (socket && all.at(door.cell, dir)?.water === 1) add('slipway', {
                    socket: socket.id
                }, slot.custom('role-prop', id, 'slipway'));
                const wall = (all.byStructure.get(id) ?? []).find((f)=>f.storey === 1 && f.drop === 0 && f.dir !== dir && !f.touching && f.faces !== 'structure' && free(neighbor(f.cell, f.dir)));
                if (wall) {
                    const cell = neighbor(wall.cell, wall.dir);
                    const pos = DIR4_NAMES[opposite(wall.dir)];
                    add('net', {
                        cell,
                        pos,
                        face: wall.dir
                    }, slot.floor(cell, pos));
                }
            } else if (role === 'inn') {
                if (socket) add('lantern', {
                    socket: socket.id
                }, slot.custom('role-prop', id, 'lantern'), {
                    back: Math.round((0.37 + steps * 0.1) * 100) / 100,
                    up: Math.round(steps * 0.16 * 100) / 100
                });
            } else if (!yard) {
                continue;
            } else if (role === 'mill-house') {
                const sacks = corner(0), cart = corner(1);
                add('sacks', sacks.at, sacks.claim);
                add('cart', cart.at, cart.claim);
            } else {
                const scope = corner(2);
                add('telescope', scope.at, scope.claim);
            }
        }
        return out;
    },
    claims: (c)=>[
            c.data.claim
        ],
    apply (c, out) {
        out.prop({
            type: 'role-prop',
            variant: c.data.variant,
            at: c.data.at,
            ...c.data.params ? {
                params: c.data.params
            } : {}
        });
    }
});
