import { rand } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { gardens } from '../../resolve/facts/gardens.fact.js';
import { socketById } from '../../resolve/facts/plan-index.fact.js';
const BEES = 10;
export default defineRule({
    id: 'L35.insects',
    part: 'life',
    tier: 3,
    priority: 650,
    about: 'Reads: garden regions, flower-box and flower-bed props. Emits: butterflies over gardens, bees by flowers (day only).',
    find ({ facts, dressing, seed }) {
        const out = [];
        for (const g of gardens(facts).list){
            const n = Math.min(3, 1 + Math.floor(g.cells.length / 8));
            for(let i = 0; i < n; i++){
                const cell = g.cells[Math.floor((i + 0.5) * g.cells.length / n)];
                out.push({
                    anchor: cell,
                    key: `g${g.id}:${i}`,
                    data: {
                        kind: 'butterfly',
                        at: {
                            cell,
                            pos: 'c'
                        }
                    }
                });
            }
        }
        let bees = 0;
        const flowers = (dressing?.props ?? []).filter((p)=>p.type === 'flower-box' || p.type === 'flower-bed');
        for (const p of flowers){
            if (bees >= BEES || rand(seed, 'L35', 'bee', p.id) >= 0.35) continue;
            const anchor = 'cell' in p.at ? p.at.cell : 'socket' in p.at ? socketById(facts, p.at.socket)?.cell : undefined;
            if (anchor === undefined) continue;
            out.push({
                anchor,
                key: `b${p.id}`,
                data: {
                    kind: 'bee',
                    at: p.at
                }
            });
            bees++;
        }
        return out;
    },
    apply (c, out, ctx) {
        out.actor({
            type: 'insect',
            variant: c.data.kind,
            at: c.data.at,
            params: {
                look: Math.floor(ctx.rand('look') * 4)
            }
        });
    }
});
