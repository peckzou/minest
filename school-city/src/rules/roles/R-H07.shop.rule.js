import { keyX, keyZ } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { distToDock } from '../joinery/houses.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
import { distToPlaza } from './trade.fact.js';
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
export function streetShopChance(steps) {
    if (steps <= 3) return 1;
    if (steps <= 6) return 0.45;
    if (steps <= 12) return 0.2;
    return 0.1;
}
export default defineRule({
    id: 'R-H07.shop',
    part: 'roles',
    tier: 1,
    priority: 9930,
    about: 'Reads: facades (street, plaza), structureInfo (storeys), distToPlaza, distToDock. Claims: the role, by a seeded roll that falls with distance from the nearest plaza. Tags shop:<type>.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const all = facades(ctx.facts);
        const docks = distToDock(ctx.facts);
        const centre = distToPlaza(ctx.facts);
        const out = [];
        for (const s of houseStructures(ctx)){
            if (ctx.plan.roles.has(s.id)) continue;
            const storeys = info.get(s.id)?.storeys ?? 1;
            const ground = (all.byStructure.get(s.id) ?? []).filter((f)=>f.storey === 1 && f.drop === 0 && !f.touching);
            let p = 0;
            for (const f of ground){
                if (f.plaza === 1) p = 1;
                else if (f.street === 1 && storeys >= 2) {
                    const steps = Math.min(...s.cells.map((c)=>centre.at(keyX(c), keyZ(c))));
                    p = Math.max(p, streetShopChance(steps));
                }
            }
            if (p === 0 || p < 1 && rand(s.seed, 'R-H07.shop') >= p) continue;
            const nearDock = s.cells.some((c)=>docks.at(keyX(c), keyZ(c)) <= 6);
            out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    nearDock
                }
            });
        }
        return out;
    },
    apply (c, out, ctx) {
        out.role(c.structure, 'shop');
        const types = TYPES.filter((t)=>t !== 'fish' || c.data.nearDock);
        const type = ctx.pick(types, types.map((t)=>t === 'fish' ? 3 : 1), 'type');
        out.tag(c.structure, `shop:${type}`);
    }
});
