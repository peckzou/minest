import { columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { DIRS, standable } from '../../resolve/facts/lib.js';
import { clearways, edgePos } from '../decoration/clearways.fact.js';
import { claimsOf, emit, placer } from './plots.js';
const RULE = 'U23.belvedere';
const MIN_TOP = 9;
const MIN_RISE = 2;
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 770,
    about: 'Reads: marble terraces (role), their top cells, the ground at their foot, clearways. Claims: the slots of its citrus pots, pergola and benches.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const [id, { role }] of plan.roles){
            if (role !== 'terrace') continue;
            const s = facts.structures.get(id);
            if (!s) continue;
            const top = new Map();
            for (const c of s.cells){
                const col = columnIndex(keyX(c), keyZ(c));
                const t = top.get(col);
                if (t === undefined || keyY(c) > keyY(t)) top.set(col, c);
            }
            const tops = [];
            let bare = true, rise = 99;
            for (const t of top.values()){
                const up = t + (1 << 12);
                if (facts.kinds.has(up) || facts.world.floors.has(up)) bare = false;
                if (standable(facts, up)) tops.push(up);
                rise = Math.min(rise, keyY(up) - facts.terrain.height[columnIndex(keyX(t), keyZ(t))]);
            }
            if (!bare || tops.length < MIN_TOP || rise < MIN_RISE) continue;
            tops.sort((a, b)=>a - b);
            const set = new Set(tops);
            const p = placer((c, pos)=>clear.free(c, pos));
            const look = (k, c)=>hash(seed, RULE, k, c) % 1000;
            const inner = tops.filter((c)=>DIRS.every((d)=>set.has(neighbor(c, d))));
            const mx = tops.reduce((a, c)=>a + keyX(c), 0) / tops.length, mz = tops.reduce((a, c)=>a + keyZ(c), 0) / tops.length;
            const middle = [
                ...inner.length ? inner : tops
            ].sort((a, b)=>Math.hypot(keyX(a) - mx, keyZ(a) - mz) - Math.hypot(keyX(b) - mx, keyZ(b) - mz) || a - b)[0];
            p.put({
                type: 'pergola',
                cell: middle,
                pos: 'c',
                face: 2,
                seats: 2,
                params: {
                    look: look('pergola', middle)
                }
            });
            for (const c of inner){
                if (c === middle || (keyX(c) - keyX(middle)) % 2 !== 0 || (keyZ(c) - keyZ(middle)) % 2 !== 0) continue;
                p.put({
                    type: 'citrus-pot',
                    cell: c,
                    pos: 'c',
                    face: 2,
                    params: {
                        look: look('pot', c)
                    }
                });
            }
            for (const d of DIRS){
                const edge = tops.filter((c)=>!set.has(neighbor(c, d)));
                if (!edge.length) continue;
                const along = (c)=>d === 0 || d === 2 ? keyX(c) : keyZ(c);
                edge.sort((a, b)=>along(a) - along(b));
                const c = edge[Math.floor(edge.length / 2)];
                if (neighbor(c, d) === NO_CELL) continue;
                p.put({
                    type: 'bench',
                    variant: 'stone',
                    cell: c,
                    pos: edgePos(d),
                    face: d,
                    seats: 2,
                    params: {
                        look: look('bench', c)
                    }
                });
            }
            for (const c of tops){
                const d = DIRS.find((e)=>!set.has(neighbor(c, e)));
                if (d === undefined || (keyX(c) + keyZ(c)) % 2 !== 0) continue;
                p.put({
                    type: 'citrus-pot',
                    cell: c,
                    pos: edgePos(d),
                    face: 2,
                    params: {
                        look: look('edge', c)
                    }
                });
            }
            if (p.items.length) out.push({
                anchor: tops[0],
                structure: id,
                data: p.items
            });
        }
        return out.sort((a, b)=>a.anchor - b.anchor);
    },
    claims: (c)=>claimsOf(c.data),
    apply: (c, out)=>emit(out, c.data)
});
