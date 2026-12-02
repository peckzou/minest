import { CELL_H, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { solid } from '../../resolve/facts/lib.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { houseFacts } from './houses.fact.js';
import { houseStructures, roleOf, roofOf } from './houses.lib.js';
const MINIMUM = {
    cottage: [
        1,
        0.7
    ],
    manor: [
        2,
        1
    ],
    inn: [
        2,
        1
    ]
};
const NONE = new Set([
    'chapel',
    'greenhouse',
    'barn',
    'smithy',
    'schoolhouse'
]);
export default defineRule({
    id: 'J11.chimneys',
    part: 'joinery',
    tier: 1,
    priority: 890,
    local: 1,
    about: 'Reads: roofRegions, roof features, roles, walls beside the roof. Emits: chimney features with chimney-top sockets.',
    find: (ctx)=>houseStructures(ctx).map((s)=>({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    s
                }
            })),
    apply (c, out, ctx) {
        const { s } = c.data;
        const role = roleOf(ctx.plan, s.id);
        const hf = houseFacts(ctx.facts);
        const eligible = [];
        const dormers = new Set();
        for (const f of ctx.plan.featuresByStructure.get(s.id) ?? [])if (f.type === 'dormer' && f.cell !== undefined) dormers.add(f.cell);
        let roofCells = 0;
        for (const region of roofRegions(ctx.facts).byStructure.get(s.id) ?? []){
            const roof = roofOf(ctx.plan, region);
            if (!roof || roof.variant === 'flat') continue;
            const pierced = new Set(region.pierced);
            for (const k of region.cells){
                if (pierced.has(k)) continue;
                roofCells++;
                if (!dormers.has(k) && hf.roofDoorAt(k) === undefined) eligible.push(k);
            }
        }
        if (eligible.length === 0 || role && NONE.has(role)) return;
        const [min, chance] = MINIMUM[role ?? 'cottage'] ?? [
            1,
            1
        ];
        let count = Math.min(3, Math.max(min, Math.floor(roofCells / 3)));
        if (count === min && min > 0 && chance < 1 && ctx.rand('any') >= chance) count = 0;
        if (count === 0) return;
        const party = (k)=>[
                0,
                1,
                2,
                3
            ].some((d)=>{
                const n = neighbor(k, d);
                return n !== NO_CELL && ctx.facts.structureAt.get(n) !== s.id && solid(ctx.facts, n);
            });
        const tallest = (k)=>Math.max(...[
                0,
                1,
                2,
                3
            ].map((d)=>hf.wallBeside(k, d)));
        const score = new Map();
        for (const k of eligible)score.set(k, (party(k) ? 2 : 0) - (tallest(k) > 1 ? 4 : 0) + ctx.rand('where', k));
        const ranked = [
            ...eligible
        ].sort((a, b)=>score.get(b) - score.get(a) || a - b);
        const chosen = [];
        for (const k of ranked){
            if (chosen.length >= count) break;
            if (chosen.some((o)=>[
                    0,
                    1,
                    2,
                    3
                ].some((d)=>neighbor(o, d) === k))) continue;
            chosen.push(k);
        }
        let flues = 0;
        for (const cell of chosen.sort((a, b)=>a - b)){
            const wall = tallest(cell);
            const pipe = role === 'stilt-house';
            const tall = !pipe && wall >= 1 && wall <= 2 && ctx.rand('flue', cell) < 0.6 && flues++ === 0;
            const against = tall ? [
                0,
                1,
                2,
                3
            ].find((d)=>hf.wallBeside(cell, d) === wall) : undefined;
            const id = out.feature({
                type: 'chimney',
                structure: s.id,
                cell,
                variant: pipe ? 'pipe' : tall ? 'tall-flue' : 'plain',
                ...tall ? {
                    params: {
                        height: Math.round((wall * CELL_H + 0.25) * 100) / 100,
                        ...against !== undefined ? {
                            against
                        } : {}
                    }
                } : {}
            });
            out.socket({
                type: 'chimney-top',
                owner: id,
                structure: s.id,
                cell
            });
        }
    }
});
