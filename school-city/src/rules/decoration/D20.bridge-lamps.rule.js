import { defineRule, slot } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
export default defineRule({
    id: 'D20.bridge-lamps',
    part: 'decoration',
    tier: 1,
    priority: 800,
    about: 'Reads: bridge-end, pier-end and (on sky bridges) arch-crown sockets. Claims: each socket.',
    find ({ facts, plan }) {
        const out = [];
        for (const s of socketsOfType(facts, 'bridge-end'))out.push({
            anchor: s.cell,
            structure: s.structure,
            key: s.id,
            data: {
                socket: s.id,
                kind: 'bridge'
            }
        });
        for (const s of socketsOfType(facts, 'pier-end'))out.push({
            anchor: s.cell,
            structure: s.structure,
            key: s.id,
            data: {
                socket: s.id,
                kind: 'pier'
            }
        });
        for (const s of socketsOfType(facts, 'arch-crown')){
            if (s.structure === undefined || plan.roles.get(s.structure)?.role !== 'sky-bridge') continue;
            out.push({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    socket: s.id,
                    kind: 'hanging'
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.socket(c.data.socket)
        ],
    apply (c, out, { rand }) {
        const at = {
            socket: c.data.socket
        };
        const lamp = c.data.kind === 'hanging' ? out.prop({
            type: 'hanging-lantern',
            at
        }) : out.prop({
            type: 'lamp',
            variant: c.data.kind === 'bridge' ? 'bridge' : 'pier',
            at,
            params: {
                look: Math.floor(rand('look') * 1000)
            }
        });
        out.socket({
            type: 'lamp-head',
            owner: lamp,
            cell: c.anchor,
            structure: c.structure
        });
    }
});
