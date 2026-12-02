import { neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { standable } from '../../resolve/facts/lib.js';
import { clearways, cornerPos } from './clearways.fact.js';
import { flights } from './flights.fact.js';
const RULE = 'D39.stair-guardians';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 610,
    about: 'Reads: flights of grand steps 3+ wide, clearways. Claims: the outer corner slot of each guardian at the head and each lamp at the foot.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const f of flights(facts).list){
            if (f.width < 3 || f.top.length < 3) continue;
            const down = f.dir, up = opposite(down);
            const pieces = [];
            const ends = (row)=>{
                const left = (down + 1) % 4, right = (down + 3) % 4;
                const first = row[0], second = row[1];
                const firstSide = neighbor(first, left) === second ? right : left;
                return [
                    [
                        first,
                        firstSide
                    ],
                    [
                        row[row.length - 1],
                        opposite(firstSide)
                    ]
                ];
            };
            ends(f.top).forEach(([t, side], i)=>{
                const n = neighbor(t, up);
                if (n === NO_CELL) return;
                const landing = [
                    n + (1 << 16),
                    n + (2 << 16)
                ].find((c)=>standable(facts, c));
                if (landing === undefined) return;
                const pos = cornerPos(down, side);
                if (clear.free(landing, pos)) pieces.push({
                    type: 'guardian',
                    cell: landing,
                    pos,
                    face: down,
                    mirror: i
                });
            });
            ends(f.bottom).forEach(([b, side], i)=>{
                const foot = neighbor(b, down);
                if (foot === NO_CELL) return;
                const pos = cornerPos(up, side);
                if (clear.free(foot, pos) && clear.headroom(foot, pos)) pieces.push({
                    type: 'lamp',
                    cell: foot,
                    pos,
                    face: down,
                    mirror: i
                });
            });
            if (pieces.length) out.push({
                anchor: f.cells[0],
                data: {
                    pieces,
                    urn: hash(seed, RULE, 'urn', f.cells[0]) % 3 === 0
                }
            });
        }
        return out;
    },
    claims: (c)=>c.data.pieces.map((p)=>slot.floor(p.cell, p.pos)),
    apply (c, out, { rand }) {
        for (const p of c.data.pieces){
            if (p.type === 'guardian') {
                out.prop({
                    type: 'guardian',
                    variant: c.data.urn ? 'urn' : 'lion',
                    at: {
                        cell: p.cell,
                        pos: p.pos,
                        face: p.face
                    },
                    params: {
                        mirror: p.mirror,
                        look: Math.floor(rand('look', p.cell) * 1000)
                    }
                });
            } else {
                const lamp = out.prop({
                    type: 'lamp',
                    variant: 'post',
                    at: {
                        cell: p.cell,
                        pos: p.pos
                    },
                    params: {
                        look: Math.floor(rand('lamp', p.cell) * 1000)
                    }
                });
                out.socket({
                    type: 'lamp-head',
                    owner: lamp,
                    cell: p.cell
                });
            }
        }
    }
});
