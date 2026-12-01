import { above, neighbor, turn } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
const RULE = 'U11-F.hall-front';
export default defineRule({
    id: RULE,
    part: 'joinery',
    tier: 2,
    priority: 916,
    about: 'Reads: town-hall roles, the main door (J06), facades (plaza right outside, exposed walls above the door), plazas (squares). Emits: arcade bays, a balcony and a clock (vista/clock, with clock-hands and flag-mount sockets).',
    find ({ plan }) {
        const out = [];
        for (const [id, { role }] of plan.roles){
            if (role !== 'town-hall') continue;
            const door = (plan.featuresByStructure.get(id) ?? []).find((f)=>f.type === 'door' && f.params?.main === 1);
            if (!door || door.cell === undefined || door.dir === undefined) continue;
            out.push({
                anchor: door.cell,
                structure: id,
                data: {
                    door
                }
            });
        }
        return out;
    },
    apply (c, out, { facts, plan }) {
        const s = c.structure;
        const all = facades(facts);
        const squares = plazas(facts);
        const mine = all.byStructure.get(s) ?? [];
        const exposed = (cell, d)=>{
            const f = all.at(cell, d);
            return !!f && f.structure === s && !f.touching;
        };
        const bays = new Set();
        for (const f of mine){
            if (f.storey !== 1 || f.plaza !== 1 || f.drop !== 0 || f.touching) continue;
            if (!squares.byCell.get(neighbor(f.cell, f.dir))?.square) continue;
            bays.add(f.cell * 4 + f.dir);
        }
        for (const k of [
            ...bays
        ].sort((a, b)=>a - b)){
            const cell = Math.floor(k / 4), d = k % 4;
            const runsOn = (side)=>bays.has(neighbor(cell, side) * 4 + d) ? 0 : 1;
            out.feature({
                type: 'arcade',
                structure: s,
                cell,
                dir: d,
                params: {
                    left: runsOn(turn(d, 1)),
                    right: runsOn(turn(d, -1))
                }
            });
        }
        const door = c.data.door;
        const d = door.dir;
        const column = [];
        for(let cell = above(door.cell); plan.structureAt.get(cell) === s && exposed(cell, d); cell = above(cell))column.push(cell);
        if (column.length === 0) return;
        const balcony = out.feature({
            type: 'balcony',
            structure: s,
            cell: column[0],
            dir: d,
            variant: 'iron'
        });
        out.socket({
            type: 'perch',
            owner: balcony,
            structure: s,
            cell: column[0],
            dir: d
        });
        let clockAt = column.length >= 2 ? column[column.length - 1] : null;
        if (clockAt === null) {
            for (const side of [
                turn(d, -1),
                turn(d, 1)
            ]){
                const n = neighbor(column[0], side);
                if (plan.structureAt.get(n) === s && exposed(n, d)) {
                    clockAt = n;
                    break;
                }
            }
        }
        if (clockAt === null) return;
        const clock = out.feature({
            type: 'vista',
            variant: 'clock',
            structure: s,
            cell: clockAt,
            dir: d
        });
        out.socket({
            type: 'clock-hands',
            owner: clock,
            structure: s,
            cell: clockAt,
            dir: d
        });
        if (column.length >= 2) out.socket({
            type: 'flag-mount',
            owner: clock,
            name: 'flag-mount',
            structure: s,
            cell: clockAt,
            dir: d
        });
    }
});
