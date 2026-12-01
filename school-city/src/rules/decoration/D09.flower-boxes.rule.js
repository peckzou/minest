import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { PLAIN_WINDOWS } from './D05.laundry-line.rule.js';
import { lucky, WORKING_ROLES } from './lib.js';
const RULE = 'D09.flower-boxes';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 1,
    priority: 910,
    about: 'Reads: window sockets, facades (sunny, storey). Claims: the window socket.',
    find ({ facts, seed }) {
        const all = facades(facts);
        const features = new Map(facts.shape.features.map((f)=>[
                f.id,
                f
            ]));
        const out = [];
        for (const s of socketsOfType(facts, 'window')){
            if (s.dir === undefined || s.owner === undefined) continue;
            const fc = all.at(s.cell, s.dir);
            if (!fc || fc.kind !== 'house' || fc.storey > DRESSING.boxTopStorey) continue;
            if (WORKING_ROLES.has(facts.shape.roles.get(fc.structure)?.role ?? '')) continue;
            if (!PLAIN_WINDOWS.has(features.get(s.owner)?.variant ?? '')) continue;
            if (!lucky(seed, RULE, s.cell, s.id, fc.sunny ? DRESSING.boxSunny : DRESSING.boxShade)) continue;
            out.push({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    socket: s.id
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.socket(c.data.socket)
        ],
    apply (c, out, ctx) {
        const s = c.structure === undefined ? undefined : ctx.plan.structures.get(c.structure);
        const family = hash(s?.seed ?? 1, 'flowers') % 5;
        out.prop({
            type: 'flower-box',
            at: {
                socket: c.data.socket
            },
            params: {
                flowers: ctx.rand('odd') < 0.25 ? (family + 1 + Math.floor(ctx.rand('which') * 4)) % 5 : family
            }
        });
    }
});
