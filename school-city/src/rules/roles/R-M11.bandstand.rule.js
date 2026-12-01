import { below, CELL_H, columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { pavilionEntries, pavilionLayout } from './pavilion.lib.js';
import { pillarsUnder } from './R-M01.temple.rule.js';
export function isBandstand(s, plan) {
    if (s.kind !== 'marble' || s.cells.length > 4 || pillarsUnder(s, plan) < 4) return false;
    const lowest = Math.min(...s.cells.map(keyY));
    const feet = new Set();
    for (const c of s.cells){
        if (keyY(c) !== lowest) continue;
        let u = below(c);
        while(u !== NO_CELL && plan.kinds.get(u) === 'pillar')u = below(u);
        if (u === NO_CELL) return false;
        if (keyY(u) >= plan.terrain.height[columnIndex(keyX(u), keyZ(u))]) return false;
        feet.add(u);
    }
    return feet.size > 0;
}
function pillarIds(s, plan) {
    const out = new Set();
    for (const cell of s.cells){
        const under = below(cell);
        if (under === NO_CELL || plan.kinds.get(under) !== 'pillar') continue;
        const p = plan.structureAt.get(under);
        if (p !== undefined) out.add(p);
    }
    return [
        ...out
    ].sort((a, b)=>a - b);
}
function doorSide(s, plan) {
    const mine = new Set(s.cells.map((c)=>`${keyX(c)},${keyZ(c)}`));
    const score = [
        0,
        0,
        0,
        0
    ];
    for (const c of s.cells){
        for(let d = 0; d < 4; d = d + 1){
            const [dx, dz] = DIR4[d];
            if (mine.has(`${keyX(c) + dx},${keyZ(c) + dz}`)) continue;
            for(let k = 1; k <= 4; k++){
                const x = keyX(c) + dx * k, z = keyZ(c) + dz * k;
                if (!inColumnBounds(x, z)) break;
                const h = plan.terrain.height[columnIndex(x, z)];
                const cell = key(x, h, z);
                if (plan.kinds.has(cell)) {
                    score[d] -= 1 / k;
                    break;
                }
                const f = plan.world.floors.get(cell);
                score[d] += f === 'path' ? 4 / k : f === 'plaza' ? 1 / k : f === 'garden' ? 0.5 / k : 0;
            }
        }
    }
    const order = [
        2,
        1,
        3,
        0
    ];
    return order.reduce((best, d)=>score[d] > score[best] + 1e-9 ? d : best, order[0]);
}
export default defineRule({
    id: 'R-M11.bandstand',
    part: 'roles',
    tier: 3,
    priority: 5995,
    about: 'Reads: marble of 4 cells or fewer on 4+ pillar shafts of 2+ standing on the ground; the floors round it. Claims: the role of each pillar under it. Emits: role bandstand; tag bandstand:<side> (the open bay); a pavilion-bay feature on each pillar (it draws the columns in its cell).',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind === 'marble' && !plan.roles.has(s.id) && isBandstand(s, plan)) out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    pillars: pillarIds(s, plan)
                }
            });
        }
        return out;
    },
    claims: (c)=>c.data.pillars.map((p)=>slot.role(p)),
    apply (c, out, { plan }) {
        const s = plan.structures.get(c.structure);
        out.role(s.id, 'bandstand');
        out.tag(s.id, [
            'bandstand:n',
            'bandstand:e',
            'bandstand:s',
            'bandstand:w'
        ][doorSide(s, plan)]);
        const xs = s.cells.map(keyX), zs = s.cells.map(keyZ);
        const x0 = Math.min(...xs), z0 = Math.min(...zs);
        let mask = 0, ground = 0, low = Infinity;
        for (const cell of s.cells){
            mask |= 1 << keyX(cell) - x0 + 4 * (keyZ(cell) - z0);
            const h = plan.terrain.height[columnIndex(keyX(cell), keyZ(cell))];
            ground = Math.max(ground, h);
            low = Math.min(low, h);
        }
        const door = doorSide(s, plan);
        const cells = s.cells.map((cell)=>[
                keyX(cell),
                keyZ(cell)
            ]);
        const pv = pavilionLayout({
            cells,
            ground,
            low,
            level: Math.min(...s.cells.map(keyY))
        });
        const entries = pavilionEntries(cells, door);
        for (const id of c.data.pillars){
            const p = plan.structures.get(id);
            const top = p.cells[p.cells.length - 1], bottom = p.cells[0];
            out.feature({
                type: 'pavilion-bay',
                structure: id,
                cell: top,
                params: {
                    mask,
                    x0,
                    z0,
                    ground,
                    low
                }
            });
            const entry = entries.some(([x, z])=>x === keyX(bottom) && z === keyZ(bottom));
            out.feature({
                type: 'pavilion-floor',
                structure: s.id,
                cell: bottom,
                ...entry ? {
                    dir: door
                } : {},
                params: {
                    lift: pv.floor - keyY(bottom) * CELL_H
                }
            });
        }
    }
});
