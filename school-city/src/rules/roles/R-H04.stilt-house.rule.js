import { below, columnIndex, keyX, keyY, keyZ, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H04.stilt-house',
    part: 'roles',
    tier: 1,
    priority: 9960,
    about: 'Reads: terrain and the kind under the lowest cells (not another house), facades (water side). Emits: role, plank-walls, a ladder, a fishing-spot socket.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        return houseStructures(ctx).filter((s)=>{
            const minY = info.get(s.id)?.minY ?? 0;
            return s.cells.filter((c)=>keyY(c) === minY).every((c)=>ctx.facts.terrain.height[columnIndex(keyX(c), keyZ(c))] === 0 && (below(c) === NO_CELL || ctx.facts.kinds.get(below(c)) !== 'house'));
        }).map((s)=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out, ctx) {
        const s = c.structure;
        out.role(s, 'stilt-house');
        out.tag(s, 'plank-walls');
        out.tag(s, 'over-water');
        const sides = (facades(ctx.facts).byStructure.get(s) ?? []).filter((f)=>f.storey === 1 && f.water === 1 && !f.touching);
        if (sides.length === 0) return;
        const order = [
            ...sides
        ].sort((a, b)=>ctx.rand('side', a.cell, a.dir) - ctx.rand('side', b.cell, b.dir));
        const ladder = order[0];
        out.feature({
            type: 'ladder',
            structure: s,
            cell: ladder.cell,
            dir: ladder.dir,
            params: {
                length: Math.max(1, keyY(ladder.cell))
            }
        });
        const spot = order.find((f)=>f.cell !== ladder.cell || f.dir !== ladder.dir) ?? ladder;
        out.socket({
            type: 'fishing-spot',
            structure: s,
            cell: spot.cell,
            dir: spot.dir
        });
    }
});
