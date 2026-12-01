import { defineRule } from '../../resolve/engine/api.js';
export default defineRule({
    id: 'J27.jettied-room',
    part: 'joinery',
    tier: 2,
    priority: 730,
    about: 'Reads: supports (brackets). Emits: a jetty feature per bracketed house cell.',
    find (ctx) {
        const out = [];
        for (const sup of ctx.facts.supports){
            if (sup.type !== 'bracket' || ctx.facts.kinds.get(sup.carries) !== 'house') continue;
            const structure = ctx.facts.structureAt.get(sup.carries);
            if (structure !== undefined) out.push({
                anchor: sup.carries,
                structure
            });
        }
        return out;
    },
    apply (c, out) {
        out.feature({
            type: 'jetty',
            structure: c.structure,
            cell: c.anchor
        });
    }
});
