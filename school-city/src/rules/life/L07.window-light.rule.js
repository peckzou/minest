import { keyY } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { featuresOfType } from '../../resolve/facts/plan-index.fact.js';
import { DUSKY } from '../../style/animation.js';
export default defineRule({
    id: 'L07.window-light',
    part: 'life',
    tier: 1,
    priority: 930,
    about: 'Reads: window features, roles. Emits: one window-light actor per house or windmill with windows, at its lowest cell, with its evening and its night.',
    find ({ facts, plan, seed }) {
        const count = new Map();
        for (const w of featuresOfType(facts, 'window'))count.set(w.structure, (count.get(w.structure) ?? 0) + 1);
        const out = [];
        for (const [id, windows] of count){
            const s = facts.structures.get(id);
            if (!s || s.cells.length === 0 || s.kind !== 'house' && s.kind !== 'windmill') continue;
            out.push({
                anchor: s.cells[0],
                structure: id,
                data: {
                    windows,
                    owl: false
                }
            });
        }
        const homes = out.filter((c)=>![
                'shop',
                'inn'
            ].includes(plan.roles.get(c.structure)?.role ?? ''));
        homes.sort((a, b)=>hash(seed, 'owl', a.structure) - hash(seed, 'owl', b.structure) || a.structure - b.structure);
        const owls = Math.round(homes.length * DUSKY.nightOwls);
        for(let i = 0; i < owls; i++)homes[i].data.owl = true;
        return out;
    },
    apply (c, out, ctx) {
        const role = ctx.plan.roles.get(c.structure)?.role ?? '';
        const shop = role === 'shop';
        const inn = role === 'inn';
        const baker = shop && hash(ctx.seed, 'baker', c.structure) % 3 === 0;
        const owl = c.data.owl;
        const s = ctx.plan.structures.get(c.structure);
        let lo = Infinity, hi = -Infinity;
        for (const cell of s.cells){
            lo = Math.min(lo, keyY(cell));
            hi = Math.max(hi, keyY(cell));
        }
        const r3 = (x)=>Math.round(x * 1000) / 1000;
        out.actor({
            type: 'window-light',
            at: {
                cell: c.anchor,
                pos: 'c'
            },
            home: c.structure,
            params: {
                order: r3(ctx.rand('order')),
                shop: shop ? 1 : 0,
                inn: inn ? 1 : 0,
                baker: baker ? 1 : 0,
                owl: owl ? 1 : 0,
                bedtime: r3(DUSKY.bedFrom + (DUSKY.bedTo - DUSKY.bedFrom) * ctx.rand('bed')),
                early: ctx.rand('early') < DUSKY.earlyRisers ? r3(0.1 + 0.5 * ctx.rand('early-at')) : 2,
                storeys: hi - lo + 1,
                windows: c.data.windows
            }
        });
    }
});
