import { keyX, keyY, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { wildGrass } from '../../resolve/facts/grass.fact.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { edgeBetween } from '../../resolve/facts/lib.js';
import { clearways, edgePos } from '../decoration/clearways.fact.js';
import { countryside } from './countryside.fact.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer } from './plots.js';
const RULE = 'U13.country-lanes';
const MILE = 8;
const GATE_RUN = 5;
const MILE_GAP = 5;
const SCHOOL_CITY_UNIVERSITIES = 20;
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 870,
    about: 'Reads: countryside (lane cells with nothing built near), streets, wildGrass, landUse, clearways. Claims: the slots of its field gates and milestones; hedgerows claim nothing.',
    find ({ facts, plan, seed }) {
        let universities = 0;
        for (const r of plan.roles.values())if (r.role === 'university') universities++;
        const thin = universities >= SCHOOL_CITY_UNIVERSITIES;
        const clear = clearways(facts);
        const grass = wildGrass(facts);
        const uses = landUse(facts);
        const country = countryside(facts);
        const hand = hash(seed, RULE, 'hand') % 2;
        const look = (k, c, d = 0)=>hash(seed, RULE, k, c, d) % 1000;
        const out = [];
        const lane = (run)=>{
            const links = (c)=>(run.street.links.get(c) ?? []).map((l)=>l.dir);
            const verge = (c, d)=>{
                if (links(c).includes(d) || edgeBetween(facts, c, d)) return NO_CELL;
                const n = neighbor(c, d);
                if (n === NO_CELL || !grass.has(n) || keyY(n) !== keyY(c) || uses.byCell.has(n)) return NO_CELL;
                if (clear.walked(n, edgePos(opposite(d)))) return NO_CELL;
                return n;
            };
            const sides = (c)=>{
                const ls = links(c);
                const out2 = [];
                const alongX = ls.includes(1) || ls.includes(3), alongZ = ls.includes(0) || ls.includes(2);
                if (alongX) out2.push(hand ? 0 : 2);
                if (alongZ) out2.push(hand ? 3 : 1);
                return out2;
            };
            return {
                links,
                verge,
                sides
            };
        };
        const hedged = new Map();
        for (const run of country.runs){
            const { links, verge, sides } = lane(run);
            for (const c of run.cells){
                const want = [];
                for (const d of sides(c)){
                    if (links(c).includes(d)) continue;
                    if (verge(c, d) !== NO_CELL) want.push(d);
                    else if (verge(c, opposite(d)) !== NO_CELL && !sides(c).includes(opposite(d))) want.push(opposite(d));
                }
                if (want.length && (!thin || Math.floor((keyX(c) + keyZ(c)) / 6) % 3 === 0)) hedged.set(c, want);
            }
        }
        const isHedged = (c, d)=>c !== NO_CELL && (hedged.get(c)?.includes(d) ?? false);
        const junctions = streets(facts).list.flatMap((st)=>[
                ...st.junctions
            ]);
        const miles = [];
        const near = (a, b, k)=>Math.abs(keyX(a) - keyX(b)) + Math.abs(keyZ(a) - keyZ(b)) <= k;
        for (const run of country.runs){
            const { links, verge } = lane(run);
            const fenceGap = (c, d)=>{
                const a = neighbor(c, (d + 1) % 4), b = neighbor(c, (d + 3) % 4);
                return a !== NO_CELL && b !== NO_CELL && edgeBetween(facts, a, d) !== undefined && edgeBetween(facts, b, d) !== undefined;
            };
            const p = placer((c, pos)=>clear.free(c, pos));
            for (const c of run.cells){
                for (const d of [
                    0,
                    1,
                    2,
                    3
                ]){
                    const n = verge(c, d);
                    if (n !== NO_CELL && fenceGap(c, d)) p.put({
                        type: 'field-gate',
                        cell: n,
                        pos: edgePos(opposite(d)),
                        face: d,
                        params: {
                            open: look('open', c, d) % 3 === 0 ? 1 : 0,
                            look: look('gate', c, d)
                        }
                    });
                }
                for (const d of hedged.get(c) ?? []){
                    const n = verge(c, d);
                    if (fenceGap(c, d)) continue;
                    const minus = (d + 3) % 4, plus = (d + 1) % 4;
                    const reach = (dir)=>{
                        let k = 0;
                        for(let cur = neighbor(c, dir); cur !== NO_CELL && isHedged(cur, d) && k < GATE_RUN; cur = neighbor(cur, dir))k++;
                        return k;
                    };
                    const before = reach(minus), after = reach(plus);
                    const lattice = (keyX(c) * 3 + keyZ(c) * 5) % 11 === 0;
                    if (lattice && before >= 2 && after >= 2) {
                        p.put({
                            type: 'field-gate',
                            cell: n,
                            pos: edgePos(opposite(d)),
                            face: d,
                            params: {
                                open: look('open', c, d) % 3 === 0 ? 1 : 0,
                                look: look('gate', c, d)
                            }
                        });
                        continue;
                    }
                    const end = (side)=>isHedged(c, side) && side !== d || isHedged(neighbor(c, side), d) || n !== NO_CELL && isHedged(neighbor(n, side), opposite(side)) ? 0 : 1;
                    const face = d;
                    const right = (face + 3) % 4, left = (face + 1) % 4;
                    p.put({
                        type: 'hedge',
                        variant: 'wild',
                        cell: n,
                        pos: edgePos(opposite(d)),
                        face,
                        claim: false,
                        params: {
                            from: end(left),
                            to: end(right),
                            look: look('hedge', c, d),
                            face
                        }
                    });
                }
                const ls = links(c);
                const straight = ls.length === 2 && ls[0] === opposite(ls[1]);
                if (straight && (keyX(c) + keyZ(c) * (MILE - 1)) % MILE === 0 && !miles.some((m)=>near(m, c, MILE_GAP)) && !junctions.some((j)=>near(j, c, 3))) {
                    const open = [
                        0,
                        1,
                        2,
                        3
                    ].filter((d)=>!ls.includes(d) && !isHedged(c, d));
                    for (const d of open){
                        if (p.put({
                            type: 'milestone',
                            cell: c,
                            pos: edgePos(d),
                            face: opposite(d),
                            params: {
                                look: look('mile', c)
                            }
                        })) {
                            miles.push(c);
                            break;
                        }
                    }
                }
            }
            if (p.items.length) out.push({
                anchor: run.cells[0],
                data: p.items
            });
        }
        return out;
    },
    claims: (c)=>claimsOf(c.data),
    apply: (c, out)=>emit(out, c.data)
});
