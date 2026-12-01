import { keyY } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { DEPTH } from '../../style/depth.js';
import { lucky } from './lib.js';
const RULE = 'D14.roof-life';
const BUSY = new Set([
    'door',
    'balcony',
    'vista',
    'corner-oriel',
    'portico'
]);
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 860,
    about: 'Reads: facades of the top storey, features on those walls. Claims: the wall face a birdhouse hangs on.',
    find ({ facts, plan, seed }) {
        const all = facades(facts);
        const info = structureInfo(facts);
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'house' || !lucky(seed, RULE, s.cells[0], 'birdhouse', DEPTH.birdhouse)) continue;
            const top = info.get(s.id)?.maxY ?? -1;
            const role = plan.roles.get(s.id)?.role;
            if (role === 'greenhouse' || role === 'town-hall') continue;
            const busy = new Set();
            for (const f of plan.featuresByStructure.get(s.id) ?? [])if (f.cell !== undefined && f.dir !== undefined && BUSY.has(f.type)) busy.add(f.cell * 4 + f.dir);
            const wall = (all.byStructure.get(s.id) ?? []).find((f)=>keyY(f.cell) === top && !f.touching && f.faces !== 'structure' && !busy.has(f.cell * 4 + f.dir) && f.drop <= 2);
            if (wall) out.push({
                anchor: wall.cell,
                structure: s.id,
                key: wall.dir,
                data: {
                    wall: wall.cell,
                    dir: wall.dir
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.custom('wall-face', c.data.wall, c.data.dir)
        ],
    apply (c, out, ctx) {
        const mount = out.socket({
            type: 'wall-mount',
            cell: c.data.wall,
            dir: c.data.dir,
            structure: c.structure
        });
        const box = out.prop({
            type: 'birdhouse',
            at: {
                socket: mount
            },
            params: {
                look: Math.floor(ctx.rand('look') * 1000)
            }
        });
        out.socket({
            type: 'perch',
            owner: box,
            cell: c.data.wall,
            dir: c.data.dir,
            structure: c.structure
        });
    }
});
