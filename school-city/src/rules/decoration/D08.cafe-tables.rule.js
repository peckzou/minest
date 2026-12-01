import { neighbor, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { clearways, edgePos } from './clearways.fact.js';
const RULE = 'D08.cafe-tables';
const MAX_TABLES = 4;
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 920,
    about: 'Reads: shop:cafe tags, facades (street or plaza right outside), clearways. Claims: the floor slot of each table and its cell.',
    find ({ facts, plan }) {
        const clear = clearways(facts);
        const all = facades(facts);
        const out = [];
        for (const [id, tags] of plan.tags){
            if (!tags.has('shop:cafe')) continue;
            const spots = [];
            const seen = new Set();
            for (const fc of all.byStructure.get(id) ?? []){
                if (fc.storey !== 1 || fc.drop !== 0 || fc.street !== 1 && fc.plaza !== 1) continue;
                const first = neighbor(fc.cell, fc.dir);
                if (first === NO_CELL) continue;
                const second = fc.plaza === 1 ? neighbor(first, fc.dir) : NO_CELL;
                for (const cell of [
                    first,
                    second
                ]){
                    if (cell === NO_CELL || seen.has(cell) || clear.doorFronts.has(cell) || clear.stairEnds.has(cell)) continue;
                    if (fc.plaza === 1 && facts.world.floors.get(cell) !== 'plaza') continue;
                    seen.add(cell);
                    const pos = fc.plaza === 1 ? 'c' : edgePos(fc.dir);
                    if (clear.free(cell, pos) && clear.headroom(cell, pos)) spots.push({
                        cell,
                        pos
                    });
                }
            }
            if (spots.length < 2) continue;
            for (const s of spots.sort((a, b)=>a.cell - b.cell).slice(0, MAX_TABLES))out.push({
                anchor: s.cell,
                structure: id,
                data: {
                    pos: s.pos
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.anchor, c.data.pos),
            slot.custom(RULE, c.anchor)
        ],
    apply (c, out, ctx) {
        const s = c.structure === undefined ? undefined : ctx.plan.structures.get(c.structure);
        const table = out.prop({
            type: 'cafe-table',
            at: {
                cell: c.anchor,
                pos: c.data.pos
            },
            params: {
                color: hash(s?.seed ?? 1, 'awning') % 5,
                look: hash(ctx.seed, RULE, c.anchor) % 1000
            }
        });
        for (const n of [
            0,
            1
        ])out.socket({
            type: 'seat',
            owner: table,
            name: `seat-${n}`,
            cell: c.anchor
        });
    }
});
