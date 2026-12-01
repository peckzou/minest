import { above, turn } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { DEPTH } from '../../style/depth.js';
import { lucky } from '../decoration/lib.js';
import { houseStructures } from '../joinery/houses.lib.js';
const RULE = 'U10.corners';
export default defineRule({
    id: RULE,
    part: 'joinery',
    tier: 2,
    priority: 914,
    about: 'Reads: facades (a street right outside two sides that meet; upper walls open on both), structureInfo (storeys), vista features. Emits: a corner-oriel feature on the upper storeys of a corner house.',
    find (ctx) {
        const { facts, plan, seed } = ctx;
        const all = facades(facts);
        const info = structureInfo(facts);
        const out = [];
        for (const s of houseStructures(ctx)){
            if ((info.get(s.id)?.storeys ?? 1) < 2) continue;
            const role = plan.roles.get(s.id)?.role;
            if (role === 'chapel' || role === 'greenhouse' || role === 'town-hall') continue;
            const vistas = new Set();
            for (const f of plan.featuresByStructure.get(s.id) ?? [])if (f.type === 'vista' && f.cell !== undefined && f.dir !== undefined) vistas.add(f.cell * 4 + f.dir);
            const open = (c, d)=>{
                const f = all.at(c, d);
                return !!f && f.structure === s.id && !f.touching && f.faces !== 'structure';
            };
            let found = null;
            for (const f of all.byStructure.get(s.id) ?? []){
                if (found) break;
                if (f.storey !== 1 || f.street !== 1 || f.drop !== 0 || f.touching) continue;
                const r = turn(f.dir, -1);
                const side = all.at(f.cell, r);
                if (!side || side.street !== 1 || side.drop !== 0 || side.touching) continue;
                let storeys = 0;
                let start = null;
                for(let c = above(f.cell); facts.structureAt.get(c) === s.id && open(c, f.dir) && open(c, r); c = above(c)){
                    if (vistas.has(c * 4 + f.dir) || vistas.has(c * 4 + r)) break;
                    start ??= c;
                    storeys++;
                }
                if (start !== null && storeys > 0) found = {
                    cell: start,
                    dir: f.dir,
                    storeys
                };
            }
            if (found && lucky(seed, RULE, found.cell, found.dir, DEPTH.cornerOriel)) out.push({
                anchor: found.cell,
                structure: s.id,
                key: found.dir,
                data: found
            });
        }
        return out;
    },
    apply (c, out, ctx) {
        const { cell, dir, storeys } = c.data;
        out.feature({
            type: 'corner-oriel',
            structure: c.structure,
            cell,
            dir,
            params: {
                storeys,
                look: Math.floor(ctx.rand('look') * 1000)
            }
        });
    }
});
