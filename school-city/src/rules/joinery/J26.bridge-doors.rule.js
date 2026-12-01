import { above, keyY } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule, findEach } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { houseFacts } from './houses.fact.js';
import { featureAt, houseStructures, isTerraceTop } from './houses.lib.js';
export default defineRule({
    id: 'J26.bridge-doors',
    part: 'joinery',
    tier: 1,
    priority: 740,
    about: 'Reads: facades, arch blocks under the cell outside. Emits: door/deck features with door sockets.',
    local: 3,
    localReplay: false,
    ...findEach(houseStructures, (ctx, s)=>{
        const all = facades(ctx.facts);
        const hf = houseFacts(ctx.facts);
        const out = [];
        const groups = new Map();
        for (const f of all.byStructure.get(s.id) ?? []){
            if (f.touching || hf.outside(f.cell, f.dir) !== 'bridge') continue;
            if (featureAt(ctx.plan, s.id, 'door', f.cell, f.dir) || featureAt(ctx.plan, s.id, 'window', f.cell, f.dir)) continue;
            const k = `${keyY(f.cell)}:${f.dir}`;
            const list = groups.get(k);
            if (list) list.push(f);
            else groups.set(k, [
                f
            ]);
        }
        for (const cell of s.cells){
            const dir = hf.roofDoorAt(cell);
            if (dir === undefined || isTerraceTop(ctx, cell)) continue;
            const k = `${keyY(cell) + 1}:${dir}`;
            const at = {
                cell: above(cell),
                dir
            };
            const list = groups.get(k);
            if (list) list.push(at);
            else groups.set(k, [
                at
            ]);
        }
        for (const list of groups.values()){
            const pick = (f)=>rand(s.seed, 'bridge-door', f.cell, f.dir);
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
