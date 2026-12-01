import { above, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { columnCount, grandSteps } from './R-M04.steps.js';
import { castleBeside, podiumRails } from './R-M08.podium.rule.js';
export function theatreOf(s, plan) {
    if (s.kind !== 'marble' || s.cells.length < 8) return null;
    const steps = grandSteps(s, plan);
    if (steps.length < 8) return null;
    const count = [
        0,
        0,
        0,
        0
    ];
    for (const st of steps)count[st.dir]++;
    const facing = count.indexOf(Math.max(...count));
    if (count[facing] * 4 < steps.length * 3) return null;
    const mine = new Set(s.cells);
    const top = new Map();
    for (const c of s.cells){
        const col = columnIndex(keyX(c), keyZ(c));
        const t = top.get(col);
        if (t === undefined || keyY(c) > keyY(t)) top.set(col, c);
    }
    const levels = new Set([
        ...top.values()
    ].map(keyY));
    if (levels.size < 3) return null;
    const highest = Math.max(...levels);
    const rows = [
        ...top.values()
    ].filter((c)=>keyY(c) === highest);
    for (const c of rows){
        const up = above(c);
        if (plan.kinds.has(up) || plan.world.floors.has(up)) return null;
        const behind = neighbor(c, opposite(facing));
        if (behind === NO_CELL) continue;
        const behindTop = top.get(columnIndex(keyX(behind), keyZ(behind)));
        if (behindTop !== undefined && keyY(behindTop) >= highest) return null;
        const ground = plan.terrain.height[columnIndex(keyX(behind), keyZ(behind))];
        if (ground > highest) return null;
        if (behindTop === undefined && plan.kinds.has(above(behind)) && ground === highest) return null;
    }
    const widths = new Map();
    for (const st of steps){
        if (st.dir !== facing) continue;
        const line = facing === 0 || facing === 2 ? keyZ(st.cell) * 64 + keyY(st.cell) : keyX(st.cell) * 64 + keyY(st.cell);
        widths.set(line, (widths.get(line) ?? 0) + 1);
    }
    if (Math.max(0, ...widths.values()) < 4) return null;
    let tiered = 0;
    for (const c of top.values()){
        let step = false;
        for(let d = 0; d < 4 && !step; d = d + 1){
            const n = neighbor(c, d);
            const t = n === NO_CELL ? undefined : top.get(columnIndex(keyX(n), keyZ(n)));
            if (t !== undefined && Math.abs(keyY(t) - keyY(c)) === 1) step = true;
        }
        if (step) tiered++;
    }
    if (tiered * 4 < columnCount(s) * 3) return null;
    const lowest = Math.min(...[
        ...top.values()
    ].map(keyY));
    const stage = new Set();
    for (const c of top.values()){
        if (keyY(c) !== lowest) continue;
        let n = c;
        for(let k = 0; k < 2; k++){
            n = neighbor(n, facing);
            if (n === NO_CELL || mine.has(n)) break;
            const g = plan.terrain.height[columnIndex(keyX(n), keyZ(n))];
            if (g !== keyY(c) || plan.kinds.has(n)) break;
            const floor = plan.world.floors.get(n);
            if (floor !== undefined && floor !== 'plaza') break;
            stage.add(n);
        }
    }
    if (stage.size < 4) return null;
    if (castleBeside(s, plan)) return null;
    return {
        facing,
        stage: [
            ...stage
        ].sort((a, b)=>a - b)
    };
}
export default defineRule({
    id: 'R-M09.theatre',
    part: 'roles',
    tier: 2,
    priority: 5977,
    about: 'Reads: marble structures with no role whose columns are tiers of steps facing one way (R-M04 shape, 3+ tiers, 4+ wide), the top row leading nowhere, 4+ open level cells in front. ' + 'Emits: role theatre; a balustrade along drops of 2+ round its top.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind !== 'marble' || plan.roles.has(s.id)) continue;
            const t = theatreOf(s, plan);
            if (t) out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: t
            });
        }
        return out;
    },
    apply (c, out, ctx) {
        const s = ctx.plan.structures.get(c.structure);
        out.role(s.id, 'theatre');
        podiumRails(ctx, s, out);
    }
});
