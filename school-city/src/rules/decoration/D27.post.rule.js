import { neighbor, NO_CELL, opposite, turn } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { DEPTH } from '../../style/depth.js';
import { clearways, cornerPos } from './clearways.fact.js';
import { lucky } from './lib.js';
const RULE = 'D27.post';
const CORNERS = [
    'ne',
    'se',
    'sw',
    'nw'
];
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 730,
    about: 'Reads: main doors opening onto a street, streets (length, cells), clearways. Claims: the corner slot of each mailbox and pillar box.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const f of plan.features){
            if (f.type !== 'door' || f.cell === undefined || f.dir === undefined || f.params?.main !== 1) continue;
            if (facts.structures.get(f.structure)?.kind !== 'house') continue;
            const front = neighbor(f.cell, f.dir);
            if (front === NO_CELL || facts.world.floors.get(front) !== 'path') continue;
            if (!lucky(seed, RULE, f.cell, 'mailbox', DEPTH.mailbox)) continue;
            const d = f.dir;
            for (const lateral of [
                turn(d, 1),
                turn(d, -1)
            ]){
                const n = neighbor(front, lateral);
                if (n === NO_CELL || facts.world.floors.get(n) !== 'path') continue;
                const pos = cornerPos(opposite(d), opposite(lateral));
                if (!clear.free(n, pos) || !clear.headroom(n, pos) || clear.doorFronts.has(n)) continue;
                out.push({
                    anchor: front,
                    key: `mailbox${d}`,
                    data: {
                        type: 'mailbox',
                        cell: n,
                        pos,
                        face: d
                    }
                });
                break;
            }
        }
        const min = Math.round(DEPTH.postboxStreet);
        for (const street of streets(facts).list){
            if (street.length < min || street.cells.filter((c)=>clear.doorFronts.has(c)).length < 2) continue;
            const mid = street.cells[Math.floor(street.cells.length / 2)];
            const mx = mid & 127, mz = mid >> 7 & 127;
            const order = [
                ...street.cells
            ].sort((a, b)=>Math.abs((a & 127) - mx) + Math.abs((a >> 7 & 127) - mz) - (Math.abs((b & 127) - mx) + Math.abs((b >> 7 & 127) - mz)) || a - b);
            let pick = null;
            for (const wall of [
                true,
                false
            ]){
                for (const c of order.slice(0, 8)){
                    const pos = CORNERS.find((p)=>clear.free(c, p) && clear.headroom(c, p) && (!wall || clear.againstWall(c, p)) && !clear.doorFronts.has(c));
                    if (pos) {
                        pick = {
                            cell: c,
                            pos
                        };
                        break;
                    }
                }
                if (pick) break;
            }
            if (pick) out.push({
                anchor: street.cells[0],
                key: 'postbox',
                data: {
                    type: 'postbox',
                    cell: pick.cell,
                    pos: pick.pos,
                    face: 2
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.data.cell, c.data.pos)
        ],
    apply (c, out, ctx) {
        const d = c.data;
        if (d.type === 'mailbox') out.prop({
            type: 'mailbox',
            at: {
                cell: d.cell,
                pos: d.pos,
                face: d.face
            },
            params: {
                look: Math.floor(ctx.rand('look') * 1000)
            }
        });
        else out.prop({
            type: 'postbox',
            at: {
                cell: d.cell,
                pos: d.pos,
                face: d.face
            }
        });
    }
});
