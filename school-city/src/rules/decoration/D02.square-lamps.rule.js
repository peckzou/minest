import { key, keyX, keyZ, neighbor } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { largestSquareAt } from '../joinery/J22.plaza-paving.rule.js';
import { clearways, cornerPos } from './clearways.fact.js';
export function squareCentre(cells) {
    const sq = largestSquareAt(cells);
    const half = Math.floor((sq.size - 1) / 2);
    return {
        cell: key(sq.x + half, sq.y, sq.z + half),
        size: sq.size,
        onCorner: sq.size % 2 === 0
    };
}
export default defineRule({
    id: 'D02.square-lamps',
    part: 'decoration',
    tier: 1,
    priority: 980,
    about: 'Reads: plazas (squares, corners, largest square), fountains, clearways. Claims: the floor slot of each lamp.',
    find ({ facts }) {
        const clear = clearways(facts);
        const out = [];
        for (const plaza of plazas(facts).list){
            if (!plaza.square) continue;
            const inside = new Set(plaza.cells);
            const taken = [];
            for (const cell of plaza.edgeCells){
                for (const [a, b] of [
                    [
                        0,
                        1
                    ],
                    [
                        1,
                        2
                    ],
                    [
                        2,
                        3
                    ],
                    [
                        3,
                        0
                    ]
                ]){
                    if (inside.has(neighbor(cell, a)) || inside.has(neighbor(cell, b))) continue;
                    const pos = cornerPos(a, b);
                    if (!clear.free(cell, pos) || !clear.headroom(cell, pos)) continue;
                    const px = keyX(cell) * 2 + (pos.includes('e') ? 1 : -1), pz = keyZ(cell) * 2 + (pos.includes('s') ? 1 : -1);
                    if (taken.some(([x, z])=>Math.abs(x - px) + Math.abs(z - pz) < DRESSING.lampCornerGap * 2)) continue;
                    taken.push([
                        px,
                        pz
                    ]);
                    out.push({
                        anchor: cell,
                        key: pos,
                        data: {
                            pos,
                            centre: false,
                            back: 0
                        }
                    });
                }
            }
            if (plaza.largestSquare >= DRESSING.lampSquare && !plaza.cells.some((c)=>facts.kinds.get(c) === 'fountain')) {
                const mid = squareCentre(plaza.cells);
                const pos = mid.onCorner ? 'se' : 'c';
                if (!facts.kinds.has(mid.cell) && clear.free(mid.cell, pos)) {
                    out.push({
                        anchor: mid.cell,
                        key: 'centre',
                        data: {
                            pos,
                            centre: true,
                            back: mid.onCorner ? 0.15 * Math.SQRT2 : 0
                        }
                    });
                }
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.anchor, c.data.pos)
        ],
    apply (c, out, { rand }) {
        const look = Math.floor(rand('look') * 1000);
        const lamp = c.data.centre ? out.prop({
            type: 'lamp',
            variant: 'four-arm',
            at: {
                cell: c.anchor,
                pos: c.data.pos
            },
            params: c.data.back ? {
                look,
                back: c.data.back
            } : {
                look
            }
        }) : out.prop({
            type: 'lamp',
            variant: 'post',
            at: {
                cell: c.anchor,
                pos: c.data.pos
            },
            params: {
                look
            }
        });
        out.socket({
            type: 'lamp-head',
            owner: lamp,
            cell: c.anchor
        });
    }
});
