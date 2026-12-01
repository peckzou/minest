import { E, keyX, keyZ, N, S, W } from '../../core/grid.js';
import { defineFact } from './api.js';
import { FloorRegionMemo, floorRegions, regionNeighbours } from './regions.js';
const memo = new FloorRegionMemo(1);
export const streets = defineFact('streets', (f)=>{
    const list = [];
    const byCell = new Map();
    memo.begin();
    for (const r of floorRegions(f, 'path')){
        const street = memo.get(f, r, ()=>streetOf(f, r));
        list.push(street);
        for (const c of r.cells)byCell.set(c, street);
    }
    return {
        list,
        byId: new Map(list.map((s)=>[
                s.id,
                s
            ])),
        byCell,
        totalLength: list.reduce((n, s)=>n + s.length, 0)
    };
});
function streetOf(f, r) {
    const links = new Map();
    for (const c of r.cells)links.set(c, regionNeighbours(f, c));
    const { junctions, branches } = junctionsOf(r.cells, links);
    const deadEnds = r.cells.filter((c)=>links.get(c).length <= 1);
    const segments = [];
    for (const [dir, axis] of [
        [
            E,
            'x'
        ],
        [
            S,
            'z'
        ]
    ]){
        const back = dir === E ? 3 : 0;
        for (const c of r.cells){
            if (links.get(c).some((l)=>l.dir === back)) continue;
            const run = [
                c
            ];
            for(let cur = c;;){
                const next = links.get(cur).find((l)=>l.dir === dir);
                if (!next) break;
                run.push(next.cell);
                cur = next.cell;
            }
            if (run.length >= 2) segments.push({
                axis,
                cells: run,
                length: run.length
            });
        }
    }
    return {
        ...r,
        length: r.area,
        junctions,
        branches,
        deadEnds,
        segments,
        links
    };
}
export const JUNCTION_REACH = 3;
function junctionsOf(cells, links) {
    const R = JUNCTION_REACH;
    const has = (a, d)=>links.get(a).some((l)=>l.dir === d);
    const across = (a, b, d)=>{
        const p = (d + 1) % 4, q = (d + 3) % 4;
        return has(a, p) && has(a, q) && has(b, p) && has(b, q);
    };
    const found = [];
    for (const c of cells){
        const n = links.get(c).length;
        if (n < 3) continue;
        const dist = new Map([
            [
                c,
                0
            ]
        ]);
        const deque = [
            c
        ];
        while(deque.length){
            const a = deque.shift();
            const da = dist.get(a);
            for (const l of links.get(a)){
                const w = across(a, l.cell, l.dir) ? 0 : 1;
                const dl = da + w;
                if (dl > R + 1 || dl >= (dist.get(l.cell) ?? Infinity)) continue;
                dist.set(l.cell, dl);
                if (w === 0) deque.unshift(l.cell);
                else deque.push(l.cell);
            }
        }
        const group = new Map();
        const sums = [];
        for (const [a, d] of dist){
            if (d !== R || group.has(a)) continue;
            const g = sums.length;
            const sum = [
                0,
                0
            ];
            sums.push(sum);
            const stack = [
                a
            ];
            group.set(a, g);
            while(stack.length){
                const b = stack.pop();
                if (dist.get(b) === R) {
                    sum[0] += keyX(b) - keyX(c);
                    sum[1] += keyZ(b) - keyZ(c);
                }
                for (const l of links.get(b)){
                    const dl = dist.get(l.cell);
                    if (dl === undefined || dl < R || group.has(l.cell)) continue;
                    group.set(l.cell, g);
                    stack.push(l.cell);
                }
            }
        }
        if (sums.length < 3) continue;
        const straight = (d)=>{
            let n = 0;
            for(let cur = c; n < 2; n++){
                cur = links.get(cur).find((l)=>l.dir === d)?.cell;
                if (cur === undefined) break;
            }
            return n;
        };
        const dirs = [
            ...new Set(sums.map(([dx, dz])=>Math.abs(dx) >= Math.abs(dz) ? dx >= 0 ? E : W : dz >= 0 ? S : N))
        ].filter((d)=>straight(d) >= 2).sort((a, b)=>a - b);
        if (dirs.length < 3) continue;
        const near = new Set();
        for (const [a, d] of dist)if (d <= R) near.add(a);
        found.push({
            cell: c,
            dirs,
            ways: sums.length,
            links: n,
            near
        });
    }
    found.sort((a, b)=>b.ways - a.ways || b.links - a.links || a.cell - b.cell);
    const kept = [];
    for (const j of found)if (!kept.some((k)=>k.near.has(j.cell))) kept.push(j);
    kept.sort((a, b)=>a.cell - b.cell);
    return {
        junctions: kept.map((j)=>j.cell),
        branches: new Map(kept.map((j)=>[
                j.cell,
                j.dirs
            ]))
    };
}
