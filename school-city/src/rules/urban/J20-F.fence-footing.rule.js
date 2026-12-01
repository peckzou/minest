import { below, edgeCells, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { standable } from '../../resolve/facts/lib.js';
import { isTerraceTop } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'J20-F.fence-footing',
    part: 'joinery',
    tier: 1,
    priority: 799,
    about: 'Reads: fence and wall runs (edge pieces), standable cells, roof features. Emits: run-bare on an edge piece with nothing flat to stand on either side. Claims: nothing.',
    find (ctx) {
        const { facts } = ctx;
        const footing = (c)=>{
            if (c === NO_CELL || !standable(facts, c)) return false;
            const under = below(c);
            const k = under === NO_CELL ? undefined : facts.kinds.get(under);
            if (k === 'house') return isTerraceTop(ctx, under);
            return k !== 'tower' && k !== 'lighthouse' && k !== 'windmill';
        };
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'fence' && s.kind !== 'wall') continue;
            for (const edge of s.edges){
                const [a, b] = edgeCells(edge);
                if (footing(a) || footing(b)) continue;
                out.push({
                    anchor: a,
                    key: `bare${edge & 1}`,
                    data: {
                        structure: s.id,
                        edge
                    }
                });
            }
        }
        return out;
    },
    apply (c, out) {
        out.feature({
            type: 'run-bare',
            structure: c.data.structure,
            edge: c.data.edge
        });
    }
});
