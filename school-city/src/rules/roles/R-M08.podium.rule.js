import { above, columnIndex, edgeOf, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { joinRailEnds, dropSides } from '../joinery/J19.edge-railing.rule.js';
import { railVariantAt, standable } from '../joinery/edges-lib.js';
import { columnCount, grandSteps } from './R-M04.steps.js';
const USES = new Set([
    'pillar',
    'marble',
    'fountain',
    'stall',
    'tree',
    'stairs'
]);
const CASTLE = new Set([
    'gateway',
    'castle-turret',
    'gatehouse',
    'keep'
]);
export function holdsSquare(s) {
    const columns = new Set(s.cells.map((c)=>columnIndex(keyX(c), keyZ(c))));
    return s.cells.some((c)=>{
        const x = keyX(c), z = keyZ(c);
        return columns.has(columnIndex(x + 1, z)) && columns.has(columnIndex(x, z + 1)) && columns.has(columnIndex(x + 1, z + 1));
    });
}
export function castleBeside(s, plan) {
    const mine = new Set(s.cells);
    for (const cell of s.cells){
        for(let d = 0; d < 4; d = d + 1){
            const e = edgeOf(cell, d);
            if (e !== NO_CELL && plan.world.edges.get(e) === 'wall') return true;
            const n = neighbor(cell, d);
            if (n === NO_CELL || mine.has(n)) continue;
            const kind = plan.kinds.get(n);
            if (kind === 'wall') return true;
            if (kind === undefined) continue;
            const other = plan.structureAt.get(n);
            const role = other === undefined ? undefined : plan.roles.get(other)?.role;
            if (role !== undefined && CASTLE.has(role)) return true;
        }
    }
    return false;
}
function carriesTemple(s, plan) {
    const mine = new Set(s.cells);
    for (const cell of s.cells){
        const up = above(cell);
        if (up === NO_CELL || mine.has(up) || plan.kinds.get(up) !== 'pillar') continue;
        let top = up;
        while(plan.kinds.get(above(top)) === 'pillar')top = above(top);
        const held = plan.structureAt.get(above(top));
        if (held !== undefined && plan.roles.get(held)?.role === 'temple') return true;
    }
    return false;
}
function topInUse(s, plan) {
    const mine = new Set(s.cells);
    let tops = 0, used = 0;
    for (const cell of s.cells){
        const up = above(cell);
        if (up === NO_CELL || mine.has(up)) continue;
        tops++;
        const kind = plan.kinds.get(up);
        if (plan.world.floors.has(up) || kind !== undefined && USES.has(kind)) used++;
    }
    return tops === 0 ? 0 : used / tops;
}
export function isPodium(s, plan) {
    if (s.kind !== 'marble' || s.cells.length < 4) return false;
    if (keyY(s.cells[s.cells.length - 1]) - keyY(s.cells[0]) + 1 < 2) return false;
    if (!holdsSquare(s)) return false;
    const flight = grandSteps(s, plan);
    if (flight.length * 2 >= columnCount(s)) return false;
    if (castleBeside(s, plan)) return false;
    const top = keyY(s.cells[s.cells.length - 1]);
    const toTheTop = flight.some((st)=>keyY(st.cell) >= top);
    return toTheTop || carriesTemple(s, plan) || topInUse(s, plan) >= 0.25;
}
function balustrades(ctx, s) {
    const mine = new Set(s.cells);
    const rails = [];
    for (const cell of s.cells){
        const up = above(cell);
        if (up === NO_CELL || mine.has(up) || !standable(ctx.facts, up)) continue;
        for (const dir of dropSides(ctx.facts, up))rails.push({
            cell: up,
            dir,
            from: 1,
            to: 1
        });
    }
    joinRailEnds(rails);
    return rails;
}
export default defineRule({
    id: 'R-M08.podium',
    part: 'roles',
    tier: 2,
    priority: 5975,
    about: 'Reads: marble structures with no role, 2+ tall with a 2 × 2, carrying a temple, cut into grand steps (not mostly stair) or with a quarter of the top in use; nothing of a castle beside. ' + 'Emits: role podium; a stone balustrade (railing) on each edge of its top that drops 2+.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind === 'marble' && !plan.roles.has(s.id) && isPodium(s, plan)) out.push({
                anchor: s.cells[0],
                structure: s.id
            });
        }
        return out;
    },
    apply (c, out, ctx) {
        const s = ctx.plan.structures.get(c.structure);
        out.role(s.id, 'podium');
        podiumRails(ctx, s, out);
    }
});
export function podiumRails(ctx, s, out) {
    for (const r of balustrades(ctx, s)){
        out.feature({
            type: 'railing',
            structure: s.id,
            cell: r.cell,
            dir: r.dir,
            variant: railVariantAt(ctx.facts, r.cell),
            params: {
                from: r.from,
                to: r.to
            }
        });
    }
}
