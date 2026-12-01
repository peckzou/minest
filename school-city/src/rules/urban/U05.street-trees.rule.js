import { keyX, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { verges } from '../../resolve/facts/verges.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { clearways } from '../decoration/clearways.fact.js';
import { landUse } from './land-use.fact.js';
const RULE = 'U05.street-trees';
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 950,
    about: 'Reads: streets (straight segments), verges, landUse, clearways. Claims: the centre slot of each planted verge cell.',
    find ({ facts, dressing }) {
        const clear = clearways(facts);
        const poles = new Set();
        for (const p of dressing?.props ?? [])if ((p.type === 'lamp' || p.type === 'signpost' || p.type === 'flag') && 'cell' in p.at) poles.add(p.at.cell);
        const verge = verges(facts);
        const uses = landUse(facts);
        const every = Math.max(2, Math.round(DRESSING.treeEvery));
        const out = [];
        const seen = new Set();
        for (const street of streets(facts).list){
            for (const seg of street.segments){
                if (seg.length < DRESSING.treeStreet) continue;
                const sides = seg.axis === 'x' ? [
                    0,
                    2
                ] : [
                    3,
                    1
                ];
                const rows = sides.map((d)=>seg.cells.map((c)=>neighbor(c, d)).filter((v)=>v !== NO_CELL && verge.byCell.has(v) && !verge.byCell.get(v).fenced && !uses.byCell.has(v)));
                const row = rows[1].length > rows[0].length ? rows[1] : rows[0];
                if (row.length < 4) continue;
                for (const v of row){
                    const along = seg.axis === 'x' ? keyX(v) : keyZ(v);
                    if (along % every !== 0 || seen.has(v)) continue;
                    if (!clear.free(v, 'c') || clear.doorFronts.has(v) || !clear.headroom(v, 'c')) continue;
                    if (DIRS.some((d)=>facts.kinds.has(neighbor(v, d)) || poles.has(neighbor(v, d)))) continue;
                    seen.add(v);
                    out.push({
                        anchor: v
                    });
                }
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.anchor, 'c')
        ],
    apply (c, out, ctx) {
        out.prop({
            type: 'street-tree',
            at: {
                cell: c.anchor,
                pos: 'c',
                face: 2
            },
            params: {
                look: hash(ctx.seed, RULE, c.anchor) % 1000
            }
        });
    }
});
