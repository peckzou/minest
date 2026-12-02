import { rand } from '../../core/rand.js';
import { defineRule, findEach } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { houseFacts } from './houses.fact.js';
import { doorScore, roleOf, STEPS_PER_LEVEL } from './houses.lib.js';
function doorStructures(ctx) {
    return [
        ...ctx.facts.structures.values()
    ].filter((s)=>s.kind === 'house' || s.kind === 'windmill').sort((a, b)=>a.id - b.id);
}
export default defineRule({
    id: 'J06.main-door',
    part: 'joinery',
    tier: 1,
    priority: 940,
    about: 'Reads: facades of the ground storey, roles. Emits: one door feature per house and windmill, with its door socket (a shop door also owns awning-mount and sign-bracket).',
    local: 3,
    localAlso: (ctx, s)=>facades(ctx.facts).alleyDigest(s),
    localReplay: false,
    ...findEach(doorStructures, (ctx, s)=>{
        const all = facades(ctx.facts);
        const hf = houseFacts(ctx.facts);
        const out = [];
        const id = s.id;
        let ground = (all.byStructure.get(id) ?? []).filter((f)=>f.storey === 1);
        if (roleOf(ctx.plan, id) === 'boathouse') {
            const wet = ground.filter((f)=>f.water === 1 || hf.outside(f.cell, f.dir) === 'deck');
            if (wet.length > 0) ground = wet;
        }
        const hall = roleOf(ctx.plan, id) === 'town-hall';
        let best = null;
        let bestScore = -Infinity;
        for (const f of ground){
            const score = doorScore(f) + (hall && f.plaza === 1 ? 3 : 0) + rand(s.seed, 'main-door', f.cell, f.dir) * 0.5;
            if (score > bestScore) {
                bestScore = score;
                best = f;
            }
        }
        if (best) out.push({
            anchor: best.cell,
            structure: id,
            key: best.dir,
            data: {
                at: best
            }
        });
        return out;
    }),
    apply (c, out, ctx) {
        const { at } = c.data;
        const structure = c.structure;
        const role = roleOf(ctx.plan, structure);
        const variant = role === 'chapel' || role === 'boathouse' || role === 'town-hall' || role === 'barn' ? 'double' : role === 'shop' || role === 'bridge-shop' ? 'shop' : 'plain';
        const steps = at.drop === 1 && at.water !== 1 ? STEPS_PER_LEVEL : 0;
        const door = out.feature({
            type: 'door',
            structure,
            cell: at.cell,
            dir: at.dir,
            variant,
            params: {
                main: 1,
                ...steps > 0 ? {
                    steps
                } : {}
            }
        });
        out.socket({
            type: 'door',
            owner: door,
            structure,
            cell: at.cell,
            dir: at.dir
        });
        if (variant === 'shop') out.socket({
            type: 'awning-mount',
            owner: door,
            structure,
            cell: at.cell,
            dir: at.dir
        });
        if (variant === 'shop' || role === 'inn') out.socket({
            type: 'sign-bracket',
            owner: door,
            structure,
            cell: at.cell,
            dir: at.dir
        });
        if (role === 'manor' && steps === 0) out.feature({
            type: 'portico',
            structure,
            cell: at.cell,
            dir: at.dir
        });
    }
});
