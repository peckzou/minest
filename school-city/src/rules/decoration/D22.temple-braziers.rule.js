import { DIR4, key, keyX, keyZ, neighbor, opposite, turn } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { clearways } from './clearways.fact.js';
import { heightAt } from './lib.js';
const RULE = 'D22.temple-braziers';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 780,
    about: 'Reads: pediment features of temples, terrain heights, clearways. Claims: the floor slot of each brazier.',
    find ({ facts, plan }) {
        const clear = clearways(facts);
        const ends = new Map();
        for (const f of plan.features){
            if (f.type !== 'pediment' || f.cell === undefined || f.dir === undefined) continue;
            if (plan.roles.get(f.structure)?.role !== 'temple') continue;
            const list = ends.get(f.structure) ?? [];
            list.push(f);
            ends.set(f.structure, list);
        }
        const out = [];
        for (const [id, list] of ends){
            const front = [
                ...list
            ].sort((a, b)=>rank(b.dir) - rank(a.dir) || (a.cell ?? 0) - (b.cell ?? 0))[0];
            const d = front.dir;
            const along = turn(d, 1);
            const row = [
                front.cell
            ];
            for (const side of [
                along,
                opposite(along)
            ]){
                for(let c = neighbor(front.cell, side); facts.structureAt.get(c) === id; c = neighbor(c, side))row.push(c);
            }
            row.sort((a, b)=>a - b);
            for (const c of [
                row[0],
                row[row.length - 1]
            ]){
                const x = keyX(c) + DIR4[d][0], z = keyZ(c) + DIR4[d][1];
                const h = heightAt(facts, x, z);
                if (h <= 0) continue;
                const ground = key(x, h, z);
                if (!clear.free(ground, 'c') || !clear.headroom(ground, 'c')) continue;
                out.push({
                    anchor: ground,
                    structure: id,
                    key: `brazier${id}`,
                    data: {
                        cell: ground,
                        dir: d
                    }
                });
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.data.cell, 'c')
        ],
    apply (c, out, ctx) {
        const b = out.prop({
            type: 'brazier',
            at: {
                cell: c.data.cell,
                pos: 'c',
                face: c.data.dir
            },
            params: {
                look: hash(ctx.seed, RULE, c.anchor) % 1000
            }
        });
        out.socket({
            type: 'lamp-head',
            owner: b,
            cell: c.data.cell,
            structure: c.structure
        });
    }
});
function rank(d) {
    return d === 2 ? 3 : d === 1 ? 2 : d === 3 ? 1 : 0;
}
