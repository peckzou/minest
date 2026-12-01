import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { DEPTH } from '../../style/depth.js';
import { farGableEnd, houseStructures, roofOf } from '../joinery/houses.lib.js';
const RULE = 'D12.weathervane';
export default defineRule({
    id: RULE,
    part: 'joinery',
    tier: 2,
    priority: 880,
    about: 'Reads: structureInfo (top level, box) of houses within reach, roof regions and roof features, finials. Emits: a finial/vane on the ridge end of a house taller than every house near it.',
    find (ctx) {
        const { facts, plan } = ctx;
        const info = structureInfo(facts);
        const reach = Math.max(1, Math.round(DEPTH.vaneReach));
        const houses = houseStructures(ctx);
        const out = [];
        for (const s of houses){
            const me = info.get(s.id);
            if (!me) continue;
            let near = 0;
            let tallest = true;
            for (const o of houses){
                if (o.id === s.id) continue;
                const them = info.get(o.id);
                if (!them) continue;
                const dx = Math.max(0, them.box.x0 - me.box.x1, me.box.x0 - them.box.x1);
                const dz = Math.max(0, them.box.z0 - me.box.z1, me.box.z0 - them.box.z1);
                if (dx + dz > reach) continue;
                near++;
                if (them.maxY >= me.maxY) {
                    tallest = false;
                    break;
                }
            }
            if (!tallest || near === 0) continue;
            if ((plan.featuresByStructure.get(s.id) ?? []).some((f)=>f.type === 'finial')) continue;
            const regions = (roofRegions(facts).byStructure.get(s.id) ?? []).filter((r)=>r.level === me.maxY);
            for (const region of regions){
                const roof = roofOf(plan, region);
                if (!roof || roof.variant !== 'gable' && roof.variant !== 'stepped-gable') continue;
                const ridge = roof.params?.ridge ?? (region.width >= region.depth ? 'x' : 'z');
                const end = farGableEnd(ctx, s.id, region, ridge);
                if (!end) continue;
                out.push({
                    anchor: end.cell,
                    structure: s.id,
                    data: {
                        cell: end.cell,
                        dir: end.dir
                    }
                });
                break;
            }
        }
        return out;
    },
    apply (c, out, ctx) {
        const figure = hash(ctx.seed, RULE, c.structure) % 3;
        out.feature({
            type: 'finial',
            variant: 'vane',
            structure: c.structure,
            cell: c.data.cell,
            dir: c.data.dir,
            params: {
                figure
            }
        });
    }
});
