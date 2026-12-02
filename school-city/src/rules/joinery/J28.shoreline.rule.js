import { DIR4, key, keyX, keyZ, neighbor, NO_CELL, opposite, turn } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DOCK } from '../../style/dock.js';
import { beachOn, DIRS, dockSide, freeWater, SIDE_POS } from '../roles/dock-shape.js';
export function rampAt(f, cell, d) {
    if (dockSide(f, cell, d) !== 'land' || !beachOn(f, cell, d)) return false;
    const land = key(keyX(cell) + DIR4[d][0], 1, keyZ(cell) + DIR4[d][1]);
    if (f.world.blocks.has(land)) return false;
    for (const p of [
        turn(d, 1),
        turn(d, 3)
    ]){
        const beside = neighbor(cell, p);
        if (beside !== NO_CELL && f.kinds.get(beside) === 'dock' && dockSide(f, beside, d) === 'land') return false;
    }
    return true;
}
export default defineRule({
    id: 'J28.shoreline',
    part: 'joinery',
    tier: 1,
    priority: 720,
    about: 'Reads: dock cells, terrain height and material beside them, dock fittings. Claims: the beach slot under a ramp. Emits: ramp, dock-pile (socket perch).',
    find ({ facts, plan }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'dock') continue;
            for (const cell of s.cells){
                for (const d of DIRS)if (rampAt(facts, cell, d)) out.push({
                    anchor: cell,
                    structure: s.id,
                    key: `r${d}`,
                    data: {
                        what: 'ramp',
                        dir: d
                    }
                });
            }
            if (s.cells.length < 2 || rand(facts.seed, 'J28', 'piles', s.id) >= DOCK.piles) continue;
            const fitted = new Set((plan.featuresByStructure.get(s.id) ?? []).map((ft)=>`${ft.cell & 0xffff}:${ft.dir}`));
            const free = [];
            for (const cell of s.cells){
                for (const d of DIRS){
                    if (dockSide(facts, cell, d) !== 'open' || fitted.has(`${cell}:${d}`)) continue;
                    const wx = keyX(cell) + DIR4[d][0], wz = keyZ(cell) + DIR4[d][1];
                    if (!freeWater(facts, wx, wz)) continue;
                    const round = DIRS.filter((n)=>n !== opposite(d)).every((n)=>freeWater(facts, wx + DIR4[n][0], wz + DIR4[n][1]));
                    if (round) free.push({
                        cell,
                        d
                    });
                }
            }
            if (free.length) {
                const pick = free[Math.floor(rand(facts.seed, 'J28', 'pile-at', s.id) * free.length)];
                out.push({
                    anchor: pick.cell,
                    structure: s.id,
                    key: `p${pick.d}`,
                    data: {
                        what: 'pile',
                        dir: pick.d
                    }
                });
            }
        }
        return out;
    },
    claims (c) {
        if (c.data.what !== 'ramp') return [];
        const d = c.data.dir;
        const land = key(keyX(c.anchor) + DIR4[d][0], 1, keyZ(c.anchor) + DIR4[d][1]);
        return [
            slot.floor(land, SIDE_POS[opposite(d)])
        ];
    },
    apply (c, out) {
        const structure = c.structure;
        const { what, dir } = c.data;
        if (what === 'ramp') {
            out.feature({
                type: 'ramp',
                structure,
                cell: c.anchor,
                dir
            });
            return;
        }
        const id = out.feature({
            type: 'dock-pile',
            structure,
            cell: c.anchor,
            dir
        });
        out.socket({
            type: 'perch',
            owner: id,
            structure,
            cell: c.anchor,
            dir
        });
    }
});
