import { DIR4, keyX, keyY, keyZ } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { openWater } from '../../resolve/facts/lib.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { DEPTH } from '../../style/depth.js';
import { clearways } from './clearways.fact.js';
import { columnSteps, heightAt, lucky } from './lib.js';
const RULE = 'D26.fingerpost';
const CORNERS = [
    'se',
    'sw',
    'ne',
    'nw'
];
const LOOK = 12;
const FINGERPOST_GAP = 8;
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 740,
    about: 'Reads: street junctions and their branches, chapels and steeples, open water, terrain, clearways. Claims: the corner slot of the junction cell the post stands on.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const church = new Set();
        for (const [id, { role }] of plan.roles){
            if (role !== 'chapel' && role !== 'steeple') continue;
            for (const c of facts.structures.get(id)?.cells ?? [])church.add(keyX(c) + keyZ(c) * 256);
        }
        const plazaCols = new Set();
        for (const p of plazas(facts).list)for (const c of p.cells)plazaCols.add(keyX(c) + keyZ(c) * 256);
        const nearPlaza = (c)=>[
                [
                    0,
                    0
                ],
                ...DIR4
            ].some(([dx, dz])=>plazaCols.has(keyX(c) + dx + (keyZ(c) + dz) * 256));
        const lucky1 = [];
        for (const street of streets(facts).list){
            for (const j of street.junctions){
                const dirs = street.branches.get(j) ?? [];
                if (dirs.length < 3 || nearPlaza(j) || !lucky(seed, RULE, j, 'post', DEPTH.fingerpost)) continue;
                lucky1.push({
                    j,
                    dirs,
                    rank: hash(seed, RULE, j, 'rank')
                });
            }
        }
        lucky1.sort((a, b)=>a.rank - b.rank || a.j - b.j);
        const kept = [];
        const out = [];
        for (const { j, dirs } of lucky1){
            if (kept.some((k)=>columnSteps(k, j) < FINGERPOST_GAP)) continue;
            const pos = CORNERS.find((p)=>clear.free(j, p) && clear.headroom(j, p));
            if (!pos) continue;
            let mask = 0, signs = 0;
            for (const dir of dirs){
                mask |= 1 << dir;
                signs |= sign(j, dir) << dir * 2;
            }
            kept.push(j);
            out.push({
                anchor: j,
                key: 'post',
                data: {
                    cell: j,
                    pos,
                    mask,
                    signs
                }
            });
        }
        return out.sort((a, b)=>a.anchor - b.anchor);
        function sign(from, d) {
            const [dx, dz] = DIR4[d];
            const x0 = keyX(from), z0 = keyZ(from), y0 = keyY(from);
            for(let k = 1; k <= LOOK; k++){
                const x = x0 + dx * k, z = z0 + dz * k;
                if (church.has(x + z * 256)) return 2;
                if (openWater(facts, x, z)) return 1;
                if (heightAt(facts, x, z) >= y0 + 2) return 3;
            }
            return 0;
        }
    },
    claims: (c)=>[
            slot.floor(c.data.cell, c.data.pos)
        ],
    apply (c, out, ctx) {
        const post = out.prop({
            type: 'fingerpost',
            at: {
                cell: c.data.cell,
                pos: c.data.pos,
                face: 2
            },
            params: {
                mask: c.data.mask,
                signs: c.data.signs,
                look: Math.floor(ctx.rand('look') * 1000)
            }
        });
        out.socket({
            type: 'perch',
            owner: post,
            cell: c.data.cell
        });
    }
});
