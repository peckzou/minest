import { keyY } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { townFacts } from '../../resolve/facts/town.fact.js';
import { townColor } from './lib.js';
export default defineRule({
    id: 'D13-T.tallest-flag',
    part: 'decoration',
    tier: 1,
    priority: 865,
    townWide: true,
    about: 'Town-wide. Reads: townFacts.tallest, flag-mount sockets, roles. Claims: the socket.',
    find ({ facts, plan }) {
        const tallest = townFacts(facts).tallest;
        if (!tallest || tallest.top < 3) return [];
        const mounts = socketsOfType(facts, 'flag-mount').filter((s)=>s.structure === tallest.id);
        if (!mounts.length) return [];
        const top = mounts.reduce((a, b)=>keyY(b.cell) > keyY(a.cell) ? b : a);
        return [
            {
                anchor: top.cell,
                structure: tallest.id,
                key: top.id,
                data: {
                    socket: top.id,
                    banner: plan.roles.get(tallest.id)?.role === 'castle-turret'
                }
            }
        ];
    },
    claims: (c)=>[
            slot.socket(c.data.socket)
        ],
    apply (c, out, ctx) {
        out.prop({
            type: 'flag',
            variant: c.data.banner ? 'banner' : 'pennant',
            at: {
                socket: c.data.socket
            },
            params: {
                color: townColor(ctx.seed),
                look: Math.floor(ctx.rand('look') * 100)
            }
        });
    }
});
