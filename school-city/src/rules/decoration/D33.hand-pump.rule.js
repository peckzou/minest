import '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { townFacts } from '../../resolve/facts/town.fact.js';
import { clearways, cornerSides } from './clearways.fact.js';
const CORNERS = [
    'sw',
    'se',
    'nw',
    'ne'
];
export default defineRule({
    id: 'D33.hand-pump',
    part: 'decoration',
    tier: 3,
    priority: 670,
    townWide: true,
    about: 'Town-wide. Reads: townFacts (street length, fountains), streets (the cell with most branches), clearways. Claims: a corner slot of the busiest junction.',
    find ({ facts }) {
        const town = townFacts(facts);
        if (town.streetLength < 8 || (town.structuresByKind.get('fountain') ?? 0) > 0) return [];
        const clear = clearways(facts);
        let best = null;
        for (const street of streets(facts).list){
            for (const c of street.cells){
                const links = street.links.get(c)?.length ?? 0;
                if (!best || links > best.links || links === best.links && c < best.cell) best = {
                    cell: c,
                    links
                };
            }
        }
        if (!best) return [];
        const at = best.cell;
        return CORNERS.filter((p)=>clear.free(at, p) && clear.headroom(at, p)).map((pos)=>{
            const [ns] = cornerSides(pos);
            return {
                anchor: at,
                key: `pump-${pos}`,
                data: {
                    cell: at,
                    pos,
                    face: ns === 0 ? 2 : 0
                }
            };
        });
    },
    claims: (c)=>[
            slot.floor(c.data.cell, c.data.pos),
            slot.custom('D33', 'pump')
        ],
    apply (c, out) {
        out.prop({
            type: 'pump',
            at: {
                cell: c.data.cell,
                pos: c.data.pos,
                face: c.data.face
            }
        });
    }
});
