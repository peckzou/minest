import { CELL_H, DIR4, keyX, keyY, keyZ, SEA_Y } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { openWater } from '../../resolve/facts/lib.js';
import { heightAt, lucky, onGround } from './lib.js';
const RULE = 'D38.rope-swing';
const CHANCE = 0.4;
const ACROSS = 3;
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 3,
    priority: 620,
    about: 'Reads: willows (tree roles), open water and the bank across it. Claims: the tree’s swing slot (shared with D32).',
    find ({ facts, plan, seed }) {
        const out = [];
        for (const [id, { role }] of plan.roles){
            if (role !== 'willow') continue;
            const s = facts.structures.get(id);
            const t = s?.cells[0];
            if (t === undefined || !onGround(facts, t) || !lucky(seed, RULE, t, 'swing', CHANCE)) continue;
            const start = hash(seed, RULE, 'side', t) % 4;
            for(let k = 0; k < 4; k++){
                const d = (start + k) % 4;
                const [dx, dz] = DIR4[d];
                const x = keyX(t) + dx, z = keyZ(t) + dz;
                if (!openWater(facts, x, z)) continue;
                let bank = false;
                for(let j = 1; j <= ACROSS; j++)if (heightAt(facts, x + dx * j, z + dz * j) > 0) bank = true;
                if (!bank) continue;
                out.push({
                    anchor: t,
                    data: {
                        face: d
                    }
                });
                break;
            }
        }
        return out.sort((a, b)=>a.anchor - b.anchor);
    },
    claims: (c)=>[
            slot.custom('D32.under-the-trees', 'swing', c.anchor)
        ],
    apply (c, out, { rand }) {
        const id = out.prop({
            type: 'swing',
            variant: 'rope',
            at: {
                cell: c.anchor,
                pos: 'c',
                face: c.data.face
            },
            params: {
                look: Math.floor(rand('look') * 1000),
                drop: Math.max(0, keyY(c.anchor) * CELL_H - SEA_Y)
            }
        });
        out.socket({
            type: 'seat',
            owner: id,
            name: 'seat',
            cell: c.anchor,
            dir: c.data.face
        });
    }
});
