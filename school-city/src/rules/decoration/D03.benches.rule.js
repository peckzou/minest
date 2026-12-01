import { keyX, keyZ, neighbor, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { clearways, edgePos } from './clearways.fact.js';
import { onGround } from './lib.js';
import { streetEnds } from './street-ends.fact.js';
const RULE = 'D03.benches';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 970,
    about: 'Reads: plazas (squares, edge cells), streetEnds (dead ends with a view), clearways. Claims: the floor slot of each bench.',
    find ({ facts }) {
        const clear = clearways(facts);
        const out = [];
        for (const plaza of plazas(facts).list){
            if (!plaza.square) continue;
            const inside = new Set(plaza.cells);
            for (const cell of plaza.edgeCells){
                if ((keyX(cell) + 3 * keyZ(cell)) % 4 !== 1) continue;
                const open = DIRS.filter((d)=>!inside.has(neighbor(cell, d)));
                if (open.length !== 1) continue;
                const d = open[0];
                const pos = edgePos(d);
                if (!clear.free(cell, pos) || !clear.headroom(cell, pos) || clear.walked(cell, 'c') || clear.doorFronts.has(cell)) continue;
                out.push({
                    anchor: cell,
                    key: d,
                    data: {
                        dir: d,
                        face: opposite(d),
                        stone: !onGround(facts, cell)
                    }
                });
            }
        }
        for (const [cell, dir] of streetEnds(facts).views){
            if (clear.free(cell, edgePos(dir))) out.push({
                anchor: cell,
                key: `view${dir}`,
                data: {
                    dir,
                    face: dir,
                    stone: false
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.anchor, edgePos(c.data.dir))
        ],
    apply (c, out, ctx) {
        const { dir, face, stone } = c.data;
        const bench = out.prop({
            type: 'bench',
            variant: stone ? 'stone' : 'wood',
            at: {
                cell: c.anchor,
                pos: edgePos(dir),
                face
            },
            params: {
                look: hash(ctx.seed, RULE, c.anchor) % 1000
            }
        });
        for (const n of [
            0,
            1
        ])out.socket({
            type: 'seat',
            owner: bench,
            name: `seat-${n}`,
            cell: c.anchor,
            dir: face
        });
    }
});
