import { keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS, openWater } from '../../resolve/facts/lib.js';
import { flights } from '../decoration/flights.fact.js';
import { heightAt } from '../decoration/lib.js';
import { landUse } from './land-use.fact.js';
import { emit } from './plots.js';
const RULE = 'U19.stair-forecourt';
const DEPTH = 2;
const REACH = 4;
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 810,
    about: 'Reads: flights of grand steps, terrain, landUse, streets. Claims: a paving slot per paved cell in front of a flight.',
    find ({ facts }) {
        const uses = landUse(facts);
        const out = [];
        const bare = (c, y)=>{
            if (c === NO_CELL || keyY(c) !== y) return false;
            const x = keyX(c), z = keyZ(c);
            if (openWater(facts, x, z) || heightAt(facts, x, z) !== y) return false;
            return !facts.kinds.has(c) && !facts.world.floors.has(c) && !uses.byCell.has(c);
        };
        for (const f of flights(facts).list){
            const cells = [];
            for (const b of f.bottom){
                const y = keyY(b);
                let c = b;
                for(let k = 0; k < DEPTH; k++){
                    c = neighbor(c, f.dir);
                    if (!bare(c, y)) break;
                    cells.push(c);
                }
            }
            if (!cells.length) continue;
            const way = [];
            for (const b of f.bottom){
                const run = [];
                let c = b;
                for(let k = 0; k < DEPTH; k++)c = neighbor(c, f.dir);
                let met = false;
                for(let k = 0; k < REACH && c !== NO_CELL; k++){
                    c = neighbor(c, f.dir);
                    if (c === NO_CELL) break;
                    if (facts.world.floors.get(c) === 'path' || facts.world.floors.get(c) === 'plaza') {
                        met = true;
                        break;
                    }
                    if (!bare(c, keyY(b))) break;
                    run.push(c);
                }
                if (met) way.push(...run);
            }
            const all = [
                ...new Set([
                    ...cells,
                    ...way
                ])
            ].sort((a, b)=>a - b);
            const set = new Set(all);
            const items = all.map((c)=>{
                let mask = 0;
                for (const d of DIRS)if (set.has(neighbor(c, d))) mask |= 1 << d;
                return {
                    type: 'paving',
                    variant: 'slabs',
                    cell: c,
                    pos: 'nw',
                    face: 2,
                    claim: false,
                    params: {
                        mask
                    }
                };
            });
            out.push({
                anchor: f.cells[0],
                data: {
                    items,
                    cells: all
                }
            });
        }
        return out;
    },
    claims: (c)=>c.data.cells.map((cell)=>slot.custom('paving', cell)),
    apply: (c, out)=>emit(out, c.data.items)
});
