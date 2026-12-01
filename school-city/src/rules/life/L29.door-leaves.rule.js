import { defineRule } from '../../resolve/engine/api.js';
import { featuresOfType } from '../../resolve/facts/plan-index.fact.js';
import { navOf } from './people.lib.js';
function kindOf(variant, structureKind, rule) {
    if (structureKind === 'tower' || structureKind === 'lighthouse' || structureKind === 'marble' && rule.startsWith('R-M')) return 'tower';
    if (variant === 'double' || variant === 'shop' || variant === 'deck' || variant === 'hatch') return variant;
    return 'plain';
}
export default defineRule({
    id: 'L29.door-leaves',
    part: 'life',
    tier: 1,
    priority: 990,
    about: 'Reads: door features and their door sockets, hatches the walking graph derived. Emits: a door-leaf actor per door, which life swings open.',
    find (ctx) {
        const out = [];
        for (const f of featuresOfType(ctx.facts, 'door')){
            const socket = (ctx.plan.socketsByOwner.get(f.id) ?? []).find((s)=>s.type === 'door');
            const s = ctx.plan.structures.get(f.structure);
            if (!socket || !s) continue;
            const kind = kindOf(f.variant, s.kind, f.rule);
            out.push({
                anchor: socket.cell,
                structure: f.structure,
                key: socket.id,
                data: {
                    socket: socket.id,
                    kind,
                    steps: Math.max(0, Math.round(f.params?.steps ?? 0)),
                    look: s.hash
                }
            });
        }
        const nav = navOf(ctx);
        for (const d of nav?.doors ?? []){
            if (!d.hatch || !d.feature.startsWith('hatch@')) continue;
            const s = ctx.plan.structures.get(d.structure);
            out.push({
                anchor: d.cell,
                structure: d.structure,
                key: d.feature,
                data: {
                    cell: d.cell,
                    kind: 'hatch',
                    look: s?.hash ?? 0
                }
            });
        }
        return out;
    },
    apply (c, out) {
        const d = c.data;
        if ('socket' in d) {
            out.actor({
                type: 'door-leaf',
                variant: d.kind,
                at: {
                    socket: d.socket
                },
                home: c.structure,
                params: {
                    steps: d.steps,
                    look: d.look % 1e6
                }
            });
        } else {
            out.actor({
                type: 'door-leaf',
                variant: 'hatch',
                at: {
                    cell: d.cell,
                    pos: 'c'
                },
                home: c.structure,
                params: {
                    derived: 1,
                    look: d.look % 1e6
                }
            });
        }
    }
});
