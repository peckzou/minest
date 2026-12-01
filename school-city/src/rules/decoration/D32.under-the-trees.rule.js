import { DIR4, key, keyX, keyY, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { gardens } from '../../resolve/facts/gardens.fact.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { DEPTH } from '../../style/depth.js';
import { landUse } from '../urban/land-use.fact.js';
import { orchards } from '../urban/orchards.fact.js';
import { clearways, edgePos } from './clearways.fact.js';
import { lucky } from './lib.js';
const RULE = 'D32.under-the-trees';
const BROAD = new Set([
    'round-tree',
    'fruit-tree',
    'grove-tree',
    'willow'
]);
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 680,
    about: 'Reads: trees and their roles, gardens and their roles, landUse (courtyards, yards, parks, fields), clearways. Claims: the slot of each swing, hammock and picnic.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const uses = landUse(facts);
        const out = [];
        const broad = new Set();
        for (const s of facts.structures.values()){
            if (s.kind !== 'tree' || !BROAD.has(plan.roles.get(s.id)?.role ?? '')) continue;
            let foot = s.cells[0];
            for (const c of s.cells)if (keyY(c) < keyY(foot)) foot = c;
            broad.add(foot);
        }
        const planted = orchards(facts);
        const homely = (c)=>{
            if (c === NO_CELL) return false;
            const use = uses.byCell.get(c)?.use;
            return facts.world.floors.get(c) === 'garden' || use === 'courtyard' || use === 'back-yard' || use === 'pocket-park' || use === 'field';
        };
        for (const t of [
            ...broad
        ].sort((a, b)=>a - b)){
            if ((homely(t) || DIRS.some((d)=>homely(neighbor(t, d)))) && lucky(seed, RULE, t, 'swing', DEPTH.swing)) {
                const d = DIRS.find((e)=>{
                    const n = neighbor(t, e);
                    return n !== NO_CELL && !facts.kinds.has(n) && !clear.walked(t, edgePos(e)) && clear.free(n, edgePos(opposite(e)));
                });
                if (d !== undefined) out.push({
                    anchor: t,
                    key: 'swing',
                    data: {
                        type: 'swing',
                        cell: t,
                        pos: 'c',
                        face: d
                    }
                });
            }
            for (const d of [
                1,
                2
            ]){
                if (planted.byTree.has(t)) break;
                const [dx, dz] = DIR4[d];
                const other = key(keyX(t) + 2 * dx, keyY(t), keyZ(t) + 2 * dz);
                const mid = key(keyX(t) + dx, keyY(t), keyZ(t) + dz);
                if (!broad.has(other) || !clear.free(mid, 'c') || clear.walked(mid, edgePos(d)) || clear.walked(mid, edgePos(opposite(d)))) continue;
                if (!lucky(seed, RULE, t, `hammock${d}`, DEPTH.hammock)) continue;
                out.push({
                    anchor: mid,
                    key: 'hammock',
                    data: {
                        type: 'hammock',
                        cell: mid,
                        pos: 'c',
                        face: d === 1 ? 2 : 1
                    }
                });
            }
        }
        const parks = [];
        for (const g of gardens(facts).list)if (plan.roles.get(g.id)?.role === 'park-lawn') parks.push(g.cells);
        for (const f of uses.fields)if (f.kind === 'park') parks.push(f.cells);
        for (const cells of parks){
            const first = cells[0];
            if (!lucky(seed, RULE, first, 'picnic', DEPTH.picnic)) continue;
            const spot = [
                ...cells
            ].sort((a, b)=>hash(seed, RULE, 'p', a) - hash(seed, RULE, 'p', b) || a - b).find((c)=>clear.free(c, 'c') && !DIRS.some((d)=>facts.kinds.has(neighbor(c, d))));
            if (spot !== undefined) out.push({
                anchor: spot,
                key: 'picnic',
                data: {
                    type: 'picnic',
                    cell: spot,
                    pos: 'c',
                    face: 2
                }
            });
        }
        return out;
    },
    claims: (c)=>c.data.type === 'swing' ? [
            slot.custom(RULE, 'swing', c.data.cell),
            slot.floor(neighbor(c.data.cell, c.data.face), edgePos(opposite(c.data.face)))
        ] : [
            slot.floor(c.data.cell, c.data.pos)
        ],
    apply (c, out, ctx) {
        const d = c.data;
        const look = Math.floor(ctx.rand('look') * 1000);
        const id = out.prop({
            type: d.type,
            at: {
                cell: d.cell,
                pos: d.pos,
                face: d.face
            },
            params: {
                look
            }
        });
        if (d.type !== 'picnic') out.socket({
            type: 'seat',
            owner: id,
            name: d.type === 'swing' ? 'seat' : 'seat-0',
            cell: d.cell,
            dir: d.face
        });
    }
});
