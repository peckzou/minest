import { above, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL, turn } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { holdsSquare } from '../roles/R-M08.podium.rule.js';
import { columnCount } from '../roles/R-M04.steps.js';
const PLAIN = new Set([
    'terrace',
    'podium'
]);
function doorOf(s, plan) {
    const mine = new Set(s.cells);
    const height = (c)=>plan.terrain.height[columnIndex(keyX(c), keyZ(c))];
    const carved = new Set();
    for (const f of plan.featuresByStructure.get(s.id) ?? [])if (f.type === 'broad-steps' && f.cell !== undefined) carved.add(f.cell);
    const ok = (c, d)=>{
        if (!mine.has(c) || carved.has(c) || height(c) !== keyY(c) || !mine.has(above(c))) return false;
        const n = neighbor(c, d);
        if (n === NO_CELL || mine.has(n) || plan.kinds.has(n) || height(n) !== keyY(c)) return false;
        const floor = plan.world.floors.get(n);
        return floor === undefined || floor === 'path' || floor === 'plaza';
    };
    let best = null;
    const seen = new Set();
    for (const c of s.cells){
        for(let d = 0; d < 4; d = d + 1){
            if (!ok(c, d) || seen.has(`${c}:${d}`)) continue;
            const back = turn(d, 3), on = turn(d, 1);
            let start = c;
            for(let p = neighbor(start, back); p !== NO_CELL && ok(p, d); p = neighbor(p, back))start = p;
            const run = [];
            for(let p = start; p !== NO_CELL && ok(p, d); p = neighbor(p, on)){
                run.push(p);
                seen.add(`${p}:${d}`);
            }
            if (run.length < 3) continue;
            const mid = run[Math.floor((run.length - 1) / 2)];
            let near = 6;
            for (const p of run){
                let q = p;
                for(let k = 1; k <= 5 && k < near; k++){
                    q = neighbor(q, d);
                    if (q === NO_CELL) break;
                    if (plan.world.floors.has(q)) near = k;
                }
            }
            const shopfront = near <= 2 ? -1000 : 0;
            const score = shopfront + (6 - near) * 100 + run.length * 2 - d * 0.1;
            if (!best || score > best.score) best = {
                door: {
                    cell: mid,
                    dir: d
                },
                score
            };
        }
    }
    return best?.door ?? null;
}
export default defineRule({
    id: 'J29.vault-door',
    part: 'joinery',
    tier: 2,
    priority: 710,
    about: 'Reads: marble structures with role terrace or podium, 2+ storeys, 9+ columns with a 2 × 2, no door; the ground and floors at their foot. Emits: one door (socket door) in the middle of the best ground-storey wall run.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind !== 'marble' || !PLAIN.has(plan.roles.get(s.id)?.role ?? '')) continue;
            if (keyY(s.cells[s.cells.length - 1]) - keyY(s.cells[0]) < 1) continue;
            if (!holdsSquare(s) || columnCount(s) < 9 || (plan.featuresByStructure.get(s.id) ?? []).some((f)=>f.type === 'door')) continue;
            const door = doorOf(s, plan);
            if (door) out.push({
                anchor: door.cell,
                structure: s.id,
                data: door
            });
        }
        return out;
    },
    apply (c, out) {
        const { cell, dir } = c.data;
        const door = out.feature({
            type: 'door',
            variant: 'plain',
            structure: c.structure,
            cell,
            dir
        });
        out.socket({
            type: 'door',
            owner: door,
            cell,
            dir,
            structure: c.structure
        });
    }
});
