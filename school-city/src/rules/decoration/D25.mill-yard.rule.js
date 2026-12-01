import { DIR4, key, keyX, keyY, keyZ, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { emit } from '../urban/plots.js';
import { clearways, cornersOn, edgePos } from './clearways.fact.js';
import { heightAt } from './lib.js';
const RULE = 'D25.mill-yard';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 750,
    about: 'Reads: windmills on the ground, the cells beside their foot, clearways. Claims: the slot of the ladder, the sacks and the cart.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'windmill') continue;
            let foot = s.cells[0];
            for (const c of s.cells)if (keyY(c) < keyY(foot)) foot = c;
            if (keyY(foot) !== heightAt(facts, keyX(foot), keyZ(foot))) continue;
            const sides = [];
            for (const d of DIRS){
                const x = keyX(foot) + DIR4[d][0], z = keyZ(foot) + DIR4[d][1];
                if (heightAt(facts, x, z) !== keyY(foot)) continue;
                const cell = key(x, keyY(foot), z);
                if (facts.kinds.has(cell) || clear.doorFronts.has(cell) || facts.world.floors.get(cell) === 'path') continue;
                sides.push({
                    cell,
                    d
                });
            }
            sides.sort((a, b)=>hash(seed, RULE, foot, a.d) - hash(seed, RULE, foot, b.d));
            const look = (k)=>hash(seed, RULE, k, foot) % 1000;
            const things = [
                ({ cell, d })=>{
                    const pos = edgePos(opposite(d));
                    return clear.free(cell, pos) ? {
                        type: 'ladder',
                        cell,
                        pos,
                        face: d,
                        params: {
                            look: look('l'),
                            back: 0.27
                        }
                    } : null;
                },
                ({ cell, d })=>{
                    const pos = cornersOn(opposite(d))[hash(seed, RULE, 'corner', foot) % 2];
                    return clear.free(cell, pos) ? {
                        type: 'role-prop',
                        variant: 'sacks',
                        cell,
                        pos,
                        face: d
                    } : null;
                },
                ({ cell, d })=>clear.free(cell, 'c') ? {
                        type: 'role-prop',
                        variant: 'cart',
                        cell,
                        pos: 'c',
                        face: d
                    } : null
            ];
            sides.forEach((side, i)=>{
                const p = i < things.length ? things[i](side) : null;
                if (p) out.push({
                    anchor: side.cell,
                    structure: s.id,
                    key: `mill${s.id}-${i}`,
                    data: p
                });
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.data.cell, c.data.pos)
        ],
    apply: (c, out)=>emit(out, [
            c.data
        ])
});
