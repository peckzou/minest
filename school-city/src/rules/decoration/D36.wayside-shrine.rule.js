import { keyX, keyZ } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { countryside } from '../urban/countryside.fact.js';
import { clearways } from './clearways.fact.js';
import { onGround } from './lib.js';
const RULE = 'D36.wayside-shrine';
const CLEAR = 4;
const CORNERS = [
    [
        'nw',
        2
    ],
    [
        'ne',
        2
    ],
    [
        'sw',
        0
    ],
    [
        'se',
        0
    ]
];
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 640,
    about: 'Reads: street junctions, countryside (nothing built within 4), clearways. Claims: the corner slot it stands on, one shrine per junction.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const country = countryside(facts);
        const out = [];
        for (const street of streets(facts).list){
            for (const j of street.junctions){
                if ((street.branches.get(j)?.length ?? 0) < 3 || !onGround(facts, j)) continue;
                if (country.frontage(keyX(j), keyZ(j)) <= CLEAR) continue;
                const start = hash(seed, RULE, 'corner', j) % 4;
                for(let k = 0; k < 4; k++){
                    const [pos, face] = CORNERS[(start + k) % 4];
                    if (clear.free(j, pos) && clear.headroom(j, pos)) out.push({
                        anchor: j,
                        key: pos,
                        data: {
                            pos,
                            face
                        }
                    });
                }
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.anchor, c.data.pos),
            slot.custom(RULE, c.anchor)
        ],
    apply (c, out, { rand }) {
        out.prop({
            type: 'wayside-shrine',
            variant: rand('kind') < 0.55 ? 'calvary' : 'niche',
            at: {
                cell: c.anchor,
                pos: c.data.pos,
                face: c.data.face
            },
            params: {
                look: Math.floor(rand('look') * 1000)
            }
        });
    }
});
