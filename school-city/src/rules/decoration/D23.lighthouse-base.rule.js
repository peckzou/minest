import { DIR4, key, keyX, keyY, keyZ, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS, openWater } from '../../resolve/facts/lib.js';
import { emit } from '../urban/plots.js';
import { clearways, cornersOn, edgePos } from './clearways.fact.js';
import { heightAt } from './lib.js';
const RULE = 'D23.lighthouse-base';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 770,
    about: 'Reads: lighthouses (their lowest cells), terrain, open water, clearways. Claims: the slot of the fog bell and of each rock.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'lighthouse') continue;
            let foot = s.cells[0];
            for (const c of s.cells)if (keyY(c) < keyY(foot)) foot = c;
            const x = keyX(foot), z = keyZ(foot);
            const beside = [];
            for (const d of DIRS){
                const [dx, dz] = DIR4[d];
                const h = heightAt(facts, x + dx, z + dz);
                if (h <= 0 || h !== keyY(foot)) continue;
                const cell = key(x + dx, h, z + dz);
                const wet = DIRS.some((e)=>openWater(facts, x + dx + DIR4[e][0], z + dz + DIR4[e][1]));
                beside.push({
                    cell,
                    d,
                    wet
                });
            }
            const look = hash(seed, RULE, foot) % 1000;
            const order = [
                ...beside
            ].sort((a, b)=>Number(b.wet) - Number(a.wet) || a.d - b.d);
            const bell = order.find((b)=>clear.free(b.cell, 'c') && clear.headroom(b.cell, 'c'));
            if (bell) out.push({
                anchor: bell.cell,
                structure: s.id,
                key: `bell${s.id}`,
                data: {
                    type: 'fog-bell',
                    cell: bell.cell,
                    pos: 'c',
                    face: bell.d,
                    params: {
                        look
                    }
                }
            });
            let rocks = 0;
            for (const b of beside){
                if (!b.wet) continue;
                for (const e of DIRS){
                    if (e === opposite(b.d)) continue;
                    const [ex, ez] = DIR4[e];
                    if (!openWater(facts, keyX(b.cell) + ex, keyZ(b.cell) + ez)) continue;
                    for (const pos of [
                        edgePos(e),
                        ...cornersOn(e)
                    ]){
                        if (rocks >= 4 || !clear.free(b.cell, pos) || bell && bell.cell === b.cell && pos === 'c') continue;
                        out.push({
                            anchor: b.cell,
                            structure: s.id,
                            key: `rock${s.id}-${pos}`,
                            data: {
                                type: 'boulder',
                                cell: b.cell,
                                pos,
                                params: {
                                    size: 0.8 + hash(seed, RULE, b.cell, pos) % 20 / 100,
                                    look: hash(seed, RULE, 'r', b.cell, pos) % 1000
                                }
                            }
                        });
                        rocks++;
                    }
                }
            }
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
