import { DIR4, key, keyX, keyY, keyZ, NO_CELL, opposite } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { waterfront } from '../../resolve/facts/waterfront.fact.js';
import { openWater } from '../../resolve/facts/lib.js';
import { BEACH } from '../../style/scenes.js';
import { frontDoor, homes, navOf, steps } from './people.lib.js';
import { heartOf } from './town.lib.js';
export const BEACH_MIN = 4;
export const BEACH_TOWN = 8;
export const BEACHES = 2;
export function beachesOf(ctx) {
    const nav = navOf(ctx);
    if (!nav || homes(ctx).length < BEACH_TOWN) return [];
    const doors = new Map();
    for (const h of homes(ctx)){
        const d = frontDoor(nav, h.id);
        if (d) doors.set(nav.part[d.node], (doors.get(nav.part[d.node]) ?? 0) + 1);
    }
    const main = [
        ...doors
    ].sort((a, b)=>b[1] - a[1] || a[0] - b[0])[0]?.[0];
    if (main === undefined) return [];
    const doorCells = homes(ctx).map((h)=>frontDoor(nav, h.id)).filter((d)=>d !== null && nav.part[d.node] === main).map((d)=>nav.nodes[d.node].cell);
    const toDoor = (c)=>Math.min(...doorCells.map((d)=>steps(c, d)));
    const wf = waterfront(ctx.facts);
    const sand = [];
    const sea = new Map();
    for (const cell of wf.cells){
        const n = nav.nodeAt.get(cell);
        if (n === undefined || nav.part[n] !== main) continue;
        const node = nav.nodes[n];
        if (node.surface !== 'sand' || node.clutter) continue;
        const sides = wf.sides.get(cell) ?? [];
        let best = null, most = -1;
        for (const d of sides){
            let wet = 0;
            for(let k = 1; k <= 4; k++)if (openWater(ctx.facts, keyX(cell) + DIR4[d][0] * k, keyZ(cell) + DIR4[d][1] * k)) wet++;
            if (wet > most || wet === most && best !== null && d < best) {
                most = wet;
                best = d;
            }
        }
        if (best === null) continue;
        sand.push(cell);
        sea.set(cell, best);
    }
    const seen = new Set();
    const out = [];
    for (const start of sand){
        if (seen.has(start)) continue;
        seen.add(start);
        const group = [
            start
        ];
        for(let i = 0; i < group.length; i++){
            const c = group[i];
            for (const o of sand){
                if (seen.has(o)) continue;
                if (Math.max(Math.abs(keyX(o) - keyX(c)), Math.abs(keyZ(o) - keyZ(c))) <= 2 && Math.abs(keyY(o) - keyY(c)) <= 1) {
                    seen.add(o);
                    group.push(o);
                }
            }
        }
        if (group.length < BEACH_MIN) continue;
        const dist = new Map(group.map((c)=>[
                c,
                toDoor(c)
            ]));
        const byNear = [
            ...group
        ].sort((a, b)=>dist.get(a) - dist.get(b) || a - b);
        const want = Math.max(1, Math.round(BEACH.pitches));
        const taken = [
            byNear[0]
        ];
        while(taken.length < want){
            const nextCell = byNear.find((c)=>!taken.includes(c) && taken.some((t)=>Math.max(Math.abs(keyX(t) - keyX(c)), Math.abs(keyZ(t) - keyZ(c))) <= 2 && Math.abs(keyY(t) - keyY(c)) <= 1));
            if (nextCell === undefined) break;
            taken.push(nextCell);
        }
        const xs = taken.map(keyX), zs = taken.map(keyZ);
        const alongX = Math.max(...xs) - Math.min(...xs) >= Math.max(...zs) - Math.min(...zs);
        taken.sort((a, b)=>alongX ? keyX(a) - keyX(b) || keyZ(a) - keyZ(b) : keyZ(a) - keyZ(b) || keyX(a) - keyX(b));
        out.push({
            cells: group,
            sea: new Map(group.map((c)=>[
                    c,
                    sea.get(c)
                ])),
            pitches: taken,
            near: dist.get(byNear[0])
        });
    }
    return out.filter((b)=>b.near <= BEACH.reach).sort((a, b)=>Math.min(12, b.cells.length) - Math.min(12, a.cells.length) || a.near - b.near || a.cells[0] - b.cells[0]);
}
export default defineRule({
    id: 'L63.beach',
    part: 'life',
    tier: 2,
    priority: 420,
    townWide: true,
    about: 'Reads: sand at the water, the walking graph, front doors. Emits: errand sockets beach|pitch along each of the two biggest beaches and beach|back behind each.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const heart = heartOf(ctx);
        const out = [];
        beachesOf(ctx).slice(0, BEACHES).forEach((beach, n)=>{
            for (const cell of beach.pitches)out.push({
                anchor: cell,
                key: `pitch${n}`,
                data: {
                    role: 'pitch',
                    beach: n,
                    dir: beach.sea.get(cell)
                }
            });
            let back = null;
            for (const c of beach.pitches){
                for(let d = 0; d < 4; d = d + 1){
                    for (const dy of [
                        0,
                        1,
                        -1
                    ]){
                        const o = key(keyX(c) + DIR4[d][0], keyY(c) + dy, keyZ(c) + DIR4[d][1]);
                        const k = o === NO_CELL ? undefined : nav.nodeAt.get(o);
                        if (k === undefined || nav.nodes[k].surface === 'sand' || nav.nodes[k].clutter || nav.part[k] !== nav.part[nav.nodeAt.get(c)]) continue;
                        const score = heart === null ? 0 : steps(o, heart);
                        if (!back || score < back.score || score === back.score && o < back.cell) back = {
                            cell: o,
                            dir: opposite(d),
                            score
                        };
                    }
                }
            }
            if (back) out.push({
                anchor: back.cell,
                key: `back${n}`,
                data: {
                    role: 'back',
                    beach: n,
                    dir: back.dir
                }
            });
        });
        return out;
    },
    apply (c, out) {
        out.socket({
            id: `L63.beach@${c.anchor}:${String(c.key)}`,
            type: 'errand',
            cell: c.anchor,
            dir: c.data.dir,
            name: `beach|${c.data.role}|${c.data.beach}`
        });
    }
});
