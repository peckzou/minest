import { defineRule } from '../../resolve/engine/api.js';
import { navOf } from './people.lib.js';
export default defineRule({
    id: 'L24.routes',
    part: 'life',
    tier: 1,
    priority: 760,
    about: 'Reads: the walking graph (single-file runs). Emits: a queue-point socket at each open end of a single-file stretch.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const out = [];
        for (const run of nav.runs){
            for (const end of run.ends)out.push({
                anchor: nav.nodes[end].cell,
                key: run.id,
                data: {
                    run: run.id
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.socket({
            type: 'queue-point',
            cell: c.anchor
        });
    }
});
