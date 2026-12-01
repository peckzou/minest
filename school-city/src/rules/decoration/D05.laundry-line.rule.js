import { keyX, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { standable } from '../../resolve/facts/lib.js';
import { occupancy, TERRAIN } from '../../resolve/facts/occupancy.fact.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { lucky, WORKING_ROLES } from './lib.js';
export const PLAIN_WINDOWS = new Set([
    'square',
    'tall',
    'arched',
    'shuttered'
]);
export const airSlot = (from, dir)=>slot.custom('air', from, dir);
const RULE = 'D05.laundry-line';
const LEVEL = 1 << 12;
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 1,
    priority: 950,
    about: 'Reads: facades of houses, window sockets, the air between two facing windows. Claims: the line between the two sockets.',
    find ({ facts, seed }) {
        const all = facades(facts);
        const occ = occupancy(facts);
        const features = new Map(facts.shape.features.map((f)=>[
                f.id,
                f
            ]));
        const windows = new Set();
        for (const s of socketsOfType(facts, 'window')){
            if (s.dir === undefined || s.owner === undefined) continue;
            if (!PLAIN_WINDOWS.has(features.get(s.owner)?.variant ?? '')) continue;
            windows.add(s.cell * 4 + s.dir);
        }
        const out = [];
        const maxGap = Math.min(3, DRESSING.laundryGapMax);
        for (const fc of all.list){
            if (fc.kind !== 'house' || fc.dir !== 1 && fc.dir !== 2) continue;
            let c = fc.cell;
            let gap = 0;
            let other = NO_CELL;
            const between = [];
            for(let k = 1; k <= maxGap + 1; k++){
                c = neighbor(c, fc.dir);
                if (c === NO_CELL || occ.flags[c] & TERRAIN) break;
                if (occ.kind[c]) {
                    if (occ.kindAt(c) === 'house' && occ.structure[c] !== fc.structure) other = c;
                    break;
                }
                between.push(c);
                gap = k;
            }
            if (other === NO_CELL || gap < 1 || gap > maxGap) continue;
            const roleOf = (c)=>facts.shape.roles.get(occ.structure[c])?.role ?? '';
            if (WORKING_ROLES.has(roleOf(fc.cell)) || WORKING_ROLES.has(roleOf(other))) continue;
            const back = (fc.dir + 2) % 4;
            if (!windows.has(fc.cell * 4 + fc.dir) && !windows.has(other * 4 + back)) continue;
            if (between.some((b)=>standable(facts, b) || b >= LEVEL && occ.kindAt(b - LEVEL) === 'stairs')) continue;
            let blocked = false;
            for (const b of between){
                if (b >= LEVEL && occ.kindAt(b - LEVEL) === 'tree') blocked = true;
                for(let d = b; d >= 0 && !(occ.flags[d] & TERRAIN); d -= LEVEL){
                    if (occ.floor[d] === 2) blocked = true;
                    if (occ.kind[d]) break;
                }
            }
            if (blocked || !lucky(seed, RULE, fc.cell, fc.dir, DRESSING.laundry)) continue;
            out.push({
                anchor: fc.cell,
                structure: fc.structure,
                key: fc.dir,
                data: {
                    to: other,
                    dir: fc.dir
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            airSlot(c.anchor, c.data.dir)
        ],
    apply (c, out, ctx) {
        const max = Math.max(1, Math.round(DRESSING.laundryPerThree));
        const dir = c.data.dir;
        const x = keyX(c.anchor), z = keyZ(c.anchor);
        const here = dir === 1 ? z : x;
        const prefix = `${RULE}@`, suffix = `:${dir}`;
        const hung = [];
        for (const p of ctx.dressing?.props ?? []){
            if (p.rule !== RULE || !p.id.endsWith(suffix)) continue;
            const cell = Number(p.id.slice(prefix.length, p.id.length - suffix.length));
            if ((dir === 1 ? keyX(cell) : keyZ(cell)) === (dir === 1 ? x : z)) hung.push(dir === 1 ? keyZ(cell) : keyX(cell));
        }
        for (const start of [
            here - 2,
            here - 1,
            here
        ]){
            if (hung.filter((t)=>t >= start && t <= start + 2).length >= max) return;
        }
        const from = out.socket({
            type: 'line-anchor',
            cell: c.anchor,
            dir,
            structure: c.structure
        });
        const to = out.socket({
            type: 'line-anchor',
            cell: c.data.to,
            dir: (dir + 2) % 4,
            structure: ctx.plan.structureAt.get(c.data.to)
        });
        const line = out.prop({
            type: 'laundry-line',
            at: {
                from,
                to
            },
            params: {
                garments: 3 + Math.floor(ctx.rand('n') * 4),
                look: Math.floor(ctx.rand('look') * 10000)
            }
        });
        out.socket({
            type: 'perch',
            owner: line,
            cell: c.anchor,
            structure: c.structure
        });
    }
});
