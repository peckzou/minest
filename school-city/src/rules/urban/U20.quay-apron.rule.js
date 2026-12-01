import { DIR4, keyX, keyZ, neighbor, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS, groundCell } from '../../resolve/facts/lib.js';
import { clearways, edgePos } from '../decoration/clearways.fact.js';
import { heightAt } from '../decoration/lib.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer } from './plots.js';
const RULE = 'U20.quay-apron';
const GAP = 4;
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 800,
    about: 'Reads: quays and quay walls, streets, bare ground, landUse, clearways. Claims: a paving slot per cobbled cell, the slot of each net rack and goods stack.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const uses = landUse(facts);
        const quay = new Set();
        for (const [id, { role }] of plan.roles){
            if (role !== 'quay' && role !== 'quay-wall' && role !== 'port') continue;
            for (const c of facts.structures.get(id)?.cells ?? [])quay.add(keyX(c) + keyZ(c) * 128);
        }
        if (!quay.size) return [];
        const isQuay = (x, z)=>quay.has(x + z * 128);
        const isStreet = (x, z)=>{
            const g = groundCell(facts, x, z);
            return g >= 0 && facts.world.floors.get(g) === 'path';
        };
        const bare = (x, z)=>{
            if (heightAt(facts, x, z) <= 0) return false;
            const g = groundCell(facts, x, z);
            return g >= 0 && !facts.kinds.has(g) && !facts.world.floors.has(g) && !uses.byCell.has(g);
        };
        const cells = [];
        const waterSide = new Map();
        for (const q of quay){
            const qx = q % 128, qz = Math.floor(q / 128);
            for(let dz = -GAP; dz <= GAP; dz++){
                for(let dx = -GAP; dx <= GAP; dx++){
                    const x = qx + dx, z = qz + dz;
                    if (Math.abs(dx) + Math.abs(dz) > GAP || heightAt(facts, x, z) <= 0) continue;
                    const c = groundCell(facts, x, z);
                    if (c < 0 || cells.includes(c) || facts.kinds.has(c) || facts.world.floors.has(c) || uses.byCell.has(c)) continue;
                    for (const d of DIRS){
                        const [ux, uz] = DIR4[d];
                        const walk = (sx, sz, hit)=>{
                            for(let k = 1; k <= GAP; k++){
                                const wx = x + sx * k, wz = z + sz * k;
                                if (hit(wx, wz)) return k;
                                if (!bare(wx, wz)) return 0;
                            }
                            return 0;
                        };
                        const toStreet = walk(ux, uz, isStreet), toQuay = walk(-ux, -uz, isQuay);
                        if (toStreet && toQuay && toStreet + toQuay - 1 <= GAP) {
                            cells.push(c);
                            if (toQuay === 1) waterSide.set(c, opposite(d));
                            break;
                        }
                    }
                }
            }
        }
        if (!cells.length) return [];
        cells.sort((a, b)=>a - b);
        const set = new Set(cells);
        const out = [];
        const seen = new Set();
        for (const start of cells){
            if (seen.has(start)) continue;
            const piece = [];
            const stack = [
                start
            ];
            seen.add(start);
            while(stack.length){
                const c = stack.pop();
                piece.push(c);
                for (const d of DIRS){
                    const n = neighbor(c, d);
                    if (set.has(n) && !seen.has(n)) {
                        seen.add(n);
                        stack.push(n);
                    }
                }
            }
            piece.sort((a, b)=>a - b);
            const p = placer((c, pos)=>clear.free(c, pos));
            for (const c of piece){
                let mask = 0;
                for (const d of DIRS)if (set.has(neighbor(c, d))) mask |= 1 << d;
                p.put({
                    type: 'paving',
                    variant: 'cobbles',
                    cell: c,
                    pos: 'nw',
                    face: 2,
                    claim: false,
                    params: {
                        mask
                    }
                });
            }
            for (const c of piece){
                const d = waterSide.get(c);
                if (d === undefined) continue;
                const roll = hash(seed, RULE, 'goods', c) % 6;
                const look = hash(seed, RULE, 'look', c) % 1000;
                if (roll === 0) p.put({
                    type: 'net-rack',
                    cell: c,
                    pos: edgePos(d),
                    face: opposite(d),
                    params: {
                        look
                    }
                });
                else if (roll === 3) p.put({
                    type: 'goods-stack',
                    variant: look % 2 ? 'barrels' : 'crates',
                    cell: c,
                    pos: edgePos(d),
                    face: opposite(d),
                    params: {
                        look
                    }
                });
            }
            out.push({
                anchor: piece[0],
                data: {
                    items: p.items,
                    cells: piece
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            ...claimsOf(c.data.items),
            ...c.data.cells.map((cell)=>slot.custom('paving', cell))
        ],
    apply: (c, out)=>emit(out, c.data.items)
});
