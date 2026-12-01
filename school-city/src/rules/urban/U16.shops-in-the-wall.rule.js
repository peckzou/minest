import { above, keyX, keyY, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { wildGrass } from '../../resolve/facts/grass.fact.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { clearways, edgePos } from '../decoration/clearways.fact.js';
import { onGround } from '../decoration/lib.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer } from './plots.js';
const RULE = 'U16.shops-in-the-wall';
const KEEP_BLANK = new Set([
    'keep',
    'gatehouse',
    'quay-wall',
    'temple',
    'plinth'
]);
const GOODS = [
    'wine',
    'bread',
    'pots',
    'cobbler',
    'fruit'
];
const RUN_MIN = 3;
const FRONT_REACH = 4;
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 840,
    about: 'Reads: facades (marble, ground storey), roles, wall features, wildGrass, clearways. Claims: the edge slot of each booth, fountain, door, bench and creeper; a paving slot per paved cell.',
    find ({ facts, plan, seed }) {
        const clear = clearways(facts);
        const grass = wildGrass(facts);
        const uses = landUse(facts);
        const strip = (f)=>{
            const cells = [];
            let c = f.cell;
            for(let k = 1; k <= FRONT_REACH + 1; k++){
                c = neighbor(c, f.dir);
                if (c === NO_CELL || keyY(c) !== keyY(f.cell)) return null;
                const floor = facts.world.floors.get(c);
                if (floor === 'path' || floor === 'plaza') return cells;
                if (!grass.has(c) || uses.byCell.has(c) && uses.byCell.get(c).use !== 'green') return null;
                cells.push(c);
            }
            return null;
        };
        const featured = new Set();
        const doors = new Set();
        for (const ft of plan.features){
            if (ft.cell === undefined || ft.dir === undefined) continue;
            if (ft.type === 'door') doors.add(`${ft.cell}:${ft.dir}`);
            else featured.add(`${ft.cell}:${ft.dir}`);
        }
        const lines = new Map();
        for (const fc of facades(facts).list){
            if (fc.kind !== 'marble' || fc.storey !== 1) continue;
            if (KEEP_BLANK.has(plan.roles.get(fc.structure)?.role ?? '')) continue;
            if (fc.faces !== 'street' && fc.faces !== 'plaza' && fc.faces !== 'ground') continue;
            if (fc.dist > 2 || featured.has(`${fc.cell}:${fc.dir}`)) continue;
            if (facts.structureAt.get(above(fc.cell)) !== fc.structure) continue;
            const out = neighbor(fc.cell, fc.dir);
            if (out === NO_CELL || keyY(out) !== keyY(fc.cell) || !onGround(facts, out) || facts.kinds.has(out)) continue;
            const line = fc.dir === 0 || fc.dir === 2 ? keyZ(fc.cell) : keyX(fc.cell);
            const k = `${fc.structure}:${fc.dir}:${line}:${keyY(fc.cell)}`;
            const list = lines.get(k);
            if (list) list.push(fc);
            else lines.set(k, [
                fc
            ]);
        }
        const out = [];
        for (const list of [
            ...lines.values()
        ].sort((a, b)=>a[0].cell - b[0].cell)){
            const along = (f)=>f.dir === 0 || f.dir === 2 ? keyX(f.cell) : keyZ(f.cell);
            list.sort((a, b)=>along(a) - along(b));
            const runs = [];
            for (const f of list){
                const last = runs[runs.length - 1];
                if (last && along(f) === along(last[last.length - 1]) + 1) last.push(f);
                else runs.push([
                    f
                ]);
            }
            for (const run of runs){
                if (run.length < RUN_MIN) continue;
                const p = placer((c, pos)=>clear.free(c, pos));
                const paved = [];
                const dir = run[0].dir;
                const fountainAt = run.length >= 4 ? run.filter((f)=>along(f) % 2 === 0 && !doors.has(`${f.cell}:${f.dir}`)).sort((a, b)=>hash(seed, RULE, 'fountain', a.cell) - hash(seed, RULE, 'fountain', b.cell))[0] : undefined;
                for (const f of run){
                    const cell = neighbor(f.cell, dir);
                    const between = strip(f);
                    const front = between !== null;
                    if (between) paved.push(...between);
                    if (along(f) % 2 !== 0 || doors.has(`${f.cell}:${f.dir}`)) continue;
                    const pos = edgePos(opposite(dir));
                    const look = hash(seed, RULE, 'look', f.cell) % 1000;
                    if (front) {
                        if (f === fountainAt) p.put({
                            type: 'wall-fountain',
                            cell,
                            pos,
                            face: dir,
                            activities: [
                                'fetch-water'
                            ]
                        });
                        else p.put({
                            type: 'wall-booth',
                            variant: GOODS[hash(seed, RULE, 'goods', f.cell) % GOODS.length],
                            cell,
                            pos,
                            face: dir,
                            activities: [
                                'vend',
                                'browse'
                            ],
                            params: {
                                inset: 0,
                                look
                            }
                        });
                    } else {
                        const byDoor = run.some((g)=>Math.abs(along(g) - along(f)) === 1 && doors.has(`${g.cell}:${g.dir}`));
                        const roll = hash(seed, RULE, 'ground', f.cell) % 10;
                        if (roll < 4 && !byDoor) p.put({
                            type: 'store-door',
                            cell,
                            pos,
                            face: dir,
                            params: {
                                inset: 0,
                                look
                            }
                        });
                        else if (roll < 7) p.put({
                            type: 'niche-bench',
                            cell,
                            pos,
                            face: dir,
                            seats: 2,
                            params: {
                                inset: 0,
                                look
                            }
                        });
                        else p.put({
                            type: 'creeper',
                            cell,
                            pos,
                            face: dir,
                            params: {
                                storeys: 2,
                                inset: 0,
                                look,
                                face: dir
                            }
                        });
                    }
                }
                const set = new Set(paved);
                for (const c of paved){
                    let mask = 0;
                    for (const d of DIRS)if (set.has(neighbor(c, d))) mask |= 1 << d;
                    p.put({
                        type: 'paving',
                        variant: 'slabs',
                        cell: c,
                        pos: 'nw',
                        face: 2,
                        claim: false,
                        params: {
                            mask
                        }
                    });
                }
                if (p.items.length) out.push({
                    anchor: run[0].cell,
                    key: dir,
                    data: {
                        items: p.items,
                        paved
                    }
                });
            }
        }
        return out;
    },
    claims: (c)=>[
            ...claimsOf(c.data.items),
            ...c.data.paved.map((cell)=>slot.custom('paving', cell))
        ],
    apply: (c, out)=>emit(out, c.data.items)
});
