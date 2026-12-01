import { keyX, keyZ } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
const CROWD = 4;
export default defineRule({
    id: 'R-T07.watchtower',
    part: 'roles',
    tier: 1,
    priority: 8930,
    about: 'Reads: tower structures with no role yet, other towers within 4. Emits: role watchtower; tag watch:pyramid or watch:crenel for all but the first of a crowd.',
    find ({ plan }) {
        const out = [];
        const towers = [
            ...plan.structures.values()
        ].filter((s)=>s.kind === 'tower' && s.cells.length > 0);
        for (const s of towers){
            if (plan.roles.has(s.id)) continue;
            const x = keyX(s.cells[0]), z = keyZ(s.cells[0]);
            const crowded = towers.some((o)=>o.id < s.id && Math.max(Math.abs(keyX(o.cells[0]) - x), Math.abs(keyZ(o.cells[0]) - z)) <= CROWD);
            out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    crowded,
                    seed: s.seed
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'watchtower');
        if (!c.data.crowded) return;
        const r = rand(c.data.seed, 'watch-look');
        if (r < 0.5) out.tag(c.structure, 'watch:pyramid');
        else if (r < 0.85) out.tag(c.structure, 'watch:crenel');
    }
});
