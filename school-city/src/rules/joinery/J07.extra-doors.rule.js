import { below, keyY, neighbor } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule, findEach } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { houseFacts } from './houses.fact.js';
import { featureAt, houseStructures, isTerraceTop } from './houses.lib.js';
export default defineRule({
    id: 'J07.extra-doors',
    part: 'joinery',
    tier: 1,
    priority: 930,
    about: 'Reads: facades, what each storey floor meets outside (houseFacts), roof features. Emits: door/deck features with door sockets.',
    local: 3,
    localReplay: false,
    ...findEach(houseStructures, (ctx, s)=>{
        const all = facades(ctx.facts);
        const hf = houseFacts(ctx.facts);
        const out = [];
        const groups = new Map();
        for (const f of all.byStructure.get(s.id) ?? []){
            if (f.touching || featureAt(ctx.plan, s.id, 'door', f.cell, f.dir)) continue;
            const what = hf.outside(f.cell, f.dir);
            const ok = what === 'deck' || what === 'stairs' ? true : what === 'ground' ? f.storey >= 2 : what === 'roof' ? isTerraceTop(ctx, below(neighbor(f.cell, f.dir))) : false;
            if (!ok) continue;
            const k = `${keyY(f.cell)}:${f.dir}`;
            const list = groups.get(k);
            if (list) list.push(f);
            else groups.set(k, [
                f
            ]);
        }
        for (const list of groups.values()){
            const main = (ctx.plan.featuresByStructure.get(s.id) ?? []).find((f)=>f.type === 'door');
            if (main && list.some((f)=>keyY(f.cell) === keyY(main.cell) && f.dir === main.dir)) continue;
            const pick = (f)=>rand(s.seed, 'extra-door', f.cell, f.dir);
            const at = [
                ...list
            ].sort((a, b)=>pick(a) - pick(b))[0];
            out.push({
                anchor: at.cell,
                structure: s.id,
                key: at.dir,
                data: {
                    at
                }
            });
        }
        return out;
    }),
    apply (c, out) {
        const { at } = c.data;
        const door = out.feature({
            type: 'door',
            structure: c.structure,
            cell: at.cell,
            dir: at.dir,
            variant: 'deck'
        });
        out.socket({
            type: 'door',
            owner: door,
            structure: c.structure,
            cell: at.cell,
            dir: at.dir
        });
    }
});
