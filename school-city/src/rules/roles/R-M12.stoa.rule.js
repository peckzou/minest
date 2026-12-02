import { above, below, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { pillarsUnder, stylobates } from './R-M01.temple.rule.js';
export function stoaOf(s, plan) {
    if (s.kind !== 'marble' || s.cells.length <= 6 || pillarsUnder(s, plan) < 4) return null;
    const mine = new Set(s.cells);
    const tops = s.cells.filter((c)=>!mine.has(above(c)));
    const level = keyY(tops[0]);
    if (tops.some((c)=>keyY(c) !== level || plan.kinds.has(above(c)))) return null;
    const xs = tops.map(keyX), zs = tops.map(keyZ);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const w = x1 - x0 + 1, d = z1 - z0 + 1;
    if (tops.length !== w * d || Math.max(w, d) < 3 * Math.min(w, d)) return null;
    const alongX = w > d;
    const sides = alongX ? [
        0,
        2
    ] : [
        3,
        1
    ];
    const lowest = Math.min(...s.cells.map(keyY));
    const plazaOn = (side)=>{
        let n = 0;
        for (const c of s.cells){
            if (keyY(c) !== lowest) continue;
            if (alongX ? keyZ(c) !== (side === 0 ? z0 : z1) : keyX(c) !== (side === 3 ? x0 : x1)) continue;
            let foot = below(c);
            while(foot !== NO_CELL && plan.kinds.get(foot) === 'pillar')foot = below(foot);
            if (foot === NO_CELL) continue;
            const ground = above(foot);
            const out1 = neighbor(ground, side), out2 = out1 === NO_CELL ? NO_CELL : neighbor(out1, side);
            if ([
                ground,
                out1,
                out2
            ].some((k)=>k !== NO_CELL && plan.world.floors.get(k) === 'plaza')) n++;
        }
        return n;
    };
    const counts = sides.map(plazaOn);
    if (Math.max(...counts) === 0) return null;
    return {
        front: counts[0] >= counts[1] ? sides[0] : sides[1]
    };
}
export default defineRule({
    id: 'R-M12.stoa',
    part: 'roles',
    tier: 3,
    priority: 5993,
    about: 'Reads: marble of 7+ cells on 4+ pillar shafts of 2+, a rectangular top 3+ times as long as wide, plaza at the foot of one long side or within 2 of it. Emits: role stoa; tag stoa:<front>; stylobates.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind !== 'marble' || plan.roles.has(s.id)) continue;
            const st = stoaOf(s, plan);
            if (st) out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: st
            });
        }
        return out;
    },
    apply (c, out, { plan }) {
        const s = plan.structures.get(c.structure);
        out.role(s.id, 'stoa');
        out.tag(s.id, `stoa:${[
            'n',
            'e',
            's',
            'w'
        ][c.data.front]}`);
        stylobates(s, plan, out);
    }
});
