import { above, below, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { distToDock } from '../joinery/houses.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
import { archRuns } from '../joinery/J15.arch-runs.fact.js';
const TYPES = [
    'bakery',
    'cafe',
    'books',
    'flowers',
    'fish',
    'tailor',
    'cheese',
    'toys'
];
export function onBridge(f, cells) {
    const runs = archRuns(f);
    const mine = new Set(cells);
    const minY = Math.min(...cells.map(keyY));
    const lowest = cells.filter((c)=>keyY(c) === minY);
    if (lowest.length === 0) return null;
    let street = false, room = false;
    for (const c of lowest){
        const under = below(c);
        const arch = under === NO_CELL ? undefined : runs.at(under);
        if (!arch) return null;
        for (const run of runs.byStructure.get(arch.run.structure) ?? []){
            for (const a of run.cells){
                const top = above(a);
                if (f.world.floors.has(top)) street = true;
                if (!mine.has(top) && !f.kinds.has(top)) room = true;
            }
            const lo = run.cells[0], hi = run.cells[run.cells.length - 1];
            for (const [end, d] of [
                [
                    lo,
                    run.axis === 'x' ? 3 : 0
                ],
                [
                    hi,
                    run.axis === 'x' ? 1 : 2
                ]
            ]){
                const beyond = neighbor(above(end), d);
                if (beyond !== NO_CELL && f.world.floors.has(beyond)) street = true;
            }
        }
    }
    return street && room ? lowest : null;
}
export default defineRule({
    id: 'R-H20.bridge-shop',
    part: 'roles',
    tier: 2,
    priority: 9965,
    about: 'Reads: house structures, the arch runs under their lowest cells, floors on and at the ends of those decks, distToDock. Claims: the role. Emits: tag shop:<type>; a jetty feature on each lowest cell.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const docks = distToDock(ctx.facts);
        const out = [];
        for (const s of houseStructures(ctx)){
            if (ctx.plan.roles.has(s.id) || !info.has(s.id) || ctx.facts.kinds.get(below(s.cells[0])) !== 'arch') continue;
            const lowest = onBridge(ctx.facts, s.cells);
            if (!lowest) continue;
            out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    nearDock: s.cells.some((c)=>docks.at(keyX(c), keyZ(c)) <= 6),
                    lowest
                }
            });
        }
        return out;
    },
    apply (c, out, ctx) {
        out.role(c.structure, 'bridge-shop');
        const types = TYPES.filter((t)=>t !== 'fish' || c.data.nearDock);
        out.tag(c.structure, `shop:${ctx.pick(types, null, 'type')}`);
        for (const cell of c.data.lowest)out.feature({
            type: 'jetty',
            structure: c.structure,
            cell
        });
    }
});
