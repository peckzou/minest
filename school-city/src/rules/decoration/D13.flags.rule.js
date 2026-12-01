import { key } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { largestSquareAt } from '../joinery/J22.plaza-paving.rule.js';
import { clearways } from './clearways.fact.js';
import { lucky, townColor } from './lib.js';
const RULE = 'D13.flags';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 1,
    priority: 870,
    about: 'Reads: flag-mount and pier-end sockets, roles, plazas (largest square), clearways. Claims: the socket, or the flagpole’s floor slot.',
    find ({ facts, seed, plan }) {
        const out = [];
        const features = new Map(plan.features.map((f)=>[
                f.id,
                f
            ]));
        for (const s of socketsOfType(facts, 'flag-mount')){
            if (s.structure === undefined) continue;
            const role = plan.roles.get(s.structure)?.role;
            const owner = s.owner === undefined ? undefined : features.get(s.owner);
            let variant = null;
            if (role === 'castle-turret') variant = 'banner';
            else if (role === 'watchtower') variant = lucky(seed, RULE, s.cell, 'tower', DRESSING.flagWatchtower) ? 'pennant' : null;
            else if (role === 'lighthouse' && owner?.type === 'gallery') variant = 'pennant';
            else if (role === 'town-hall' && owner?.type === 'vista') variant = 'wall';
            const staff = owner?.type === 'gallery' ? 0.95 : undefined;
            if (variant) out.push({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    variant,
                    staff,
                    at: {
                        socket: s.id
                    },
                    claim: slot.socket(s.id)
                }
            });
        }
        for (const s of socketsOfType(facts, 'pier-end')){
            if (!lucky(seed, RULE, s.cell, 'pier', DRESSING.flagPier)) continue;
            out.push({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    variant: 'pennant',
                    staff: 1.05,
                    at: {
                        socket: s.id
                    },
                    claim: slot.socket(s.id)
                }
            });
        }
        const clear = clearways(facts);
        for (const plaza of plazas(facts).list){
            if (plaza.largestSquare < DRESSING.flagSquare || plaza.cells.some((c)=>facts.kinds.get(c) === 'fountain')) continue;
            const sq = largestSquareAt(plaza.cells);
            const half = Math.floor((sq.size - 1) / 2);
            const odd = sq.size % 2 === 1;
            const places = [
                [
                    key(sq.x + half, sq.y, sq.z + half),
                    odd ? 'c' : 'se'
                ],
                [
                    key(sq.x + half, sq.y, sq.z),
                    odd ? 'n' : 'ne'
                ],
                [
                    key(sq.x + half, sq.y, sq.z + sq.size - 1),
                    odd ? 's' : 'se'
                ]
            ];
            const group = slot.custom(RULE, 'square', plaza.cells[0]);
            places.forEach(([cell, pos], i)=>{
                if (!clear.free(cell, pos) || !clear.headroom(cell, pos)) return;
                const back = !odd && i === 0 ? 0.15 * Math.SQRT2 : 0;
                out.push({
                    anchor: places[0][0],
                    key: `pole-${i}`,
                    data: {
                        variant: 'pole',
                        back,
                        at: back ? {
                            cell,
                            pos
                        } : {
                            cell,
                            pos,
                            face: 2
                        },
                        claim: slot.floor(cell, pos),
                        group
                    }
                });
            });
        }
        return out;
    },
    claims: (c)=>c.data.group ? [
            c.data.claim,
            c.data.group
        ] : [
            c.data.claim
        ],
    apply (c, out, ctx) {
        const look = Math.floor(ctx.rand('look') * 100);
        const color = townColor(ctx.seed);
        const params = {
            color,
            look,
            ...c.data.staff ? {
                staff: c.data.staff
            } : {},
            ...c.data.back ? {
                back: c.data.back
            } : {}
        };
        out.prop({
            type: 'flag',
            variant: c.data.variant,
            at: c.data.at,
            params
        });
    }
});
