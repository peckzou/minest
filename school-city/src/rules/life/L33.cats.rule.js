import { hashString } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
export const CATS_MAX = 6;
export default defineRule({
    id: 'L33.cats',
    part: 'life',
    tier: 3,
    priority: 670,
    townWide: true,
    about: 'Reads: house door sockets. Emits: a cat on the doorsteps of one house in five (each house’s own draw), at most 6.',
    find ({ facts, plan }) {
        const doors = new Map();
        for (const s of socketsOfType(facts, 'door')){
            if (s.structure === undefined || plan.structures.get(s.structure)?.kind !== 'house') continue;
            const had = doors.get(s.structure);
            if (!had || s.cell < had.cell || s.cell === had.cell && s.id < had.id) doors.set(s.structure, {
                id: s.id,
                cell: s.cell
            });
        }
        const list = [
            ...doors.values()
        ].map((d)=>({
                ...d,
                draw: hashString(d.id) >>> 0
            })).sort((a, b)=>a.draw - b.draw || (a.id < b.id ? -1 : 1));
        const n = Math.min(CATS_MAX, Math.floor(list.length / 5));
        return list.slice(0, n).map((d)=>({
                anchor: d.cell,
                key: d.id,
                data: {
                    socket: d.id
                }
            }));
    },
    apply (c, out, ctx) {
        out.actor({
            type: 'cat',
            at: {
                socket: c.data.socket
            },
            params: {
                look: Math.floor(ctx.rand('look') * 5)
            }
        });
    }
});
