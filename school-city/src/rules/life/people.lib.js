import { DIR4, keyX, keyZ } from '../../core/grid.js';
import { usableDoors } from '../../resolve/nav.js';
export function navOf(ctx) {
    const nav = ctx.dressing?.nav ?? null;
    return nav && nav.nodes.length > 0 ? nav : null;
}
export function homes(ctx) {
    return [
        ...ctx.facts.structures.values()
    ].filter((s)=>s.kind === 'house' && s.cells.length > 0).sort((a, b)=>a.id - b.id);
}
export function frontDoor(nav, structure) {
    return nav ? usableDoors(nav, structure)[0] ?? null : null;
}
export function steps(a, b) {
    return Math.abs(keyX(a) - keyX(b)) + Math.abs(keyZ(a) - keyZ(b));
}
export function toward(from, to) {
    const dx = keyX(to) - keyX(from), dz = keyZ(to) - keyZ(from);
    let best = 0;
    let score = -Infinity;
    for(let d = 0; d < 4; d = d + 1){
        const s = dx * DIR4[d][0] + dz * DIR4[d][1];
        if (s > score) {
            score = s;
            best = d;
        }
    }
    return best;
}
