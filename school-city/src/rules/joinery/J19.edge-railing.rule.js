import { above, below, edgeOf, keyX, keyY, keyZ, neighbor, NO_CELL, turn } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { FENCE } from '../../style/edges.js';
import { DIRS, railVariantAt, standable, surfaceBelow } from './edges-lib.js';
export function dropSides(t, cell) {
    const y = keyY(cell);
    const out = [];
    for (const d of DIRS){
        const e = edgeOf(cell, d);
        if (e !== NO_CELL && t.world.edges.has(e)) continue;
        const n = neighbor(cell, d);
        if (n === NO_CELL) continue;
        if (t.kinds.get(n) === 'stairs') continue;
        const under = below(n);
        if (under !== NO_CELL && t.kinds.get(under) === 'stairs') continue;
        const surface = surfaceBelow(t, keyX(n), keyZ(n), y);
        if (surface === 'wall' || y - surface < FENCE.drop) continue;
        out.push(d);
    }
    return out;
}
const FROM = [
    [
        1,
        0
    ],
    [
        1,
        1
    ],
    [
        0,
        1
    ],
    [
        0,
        0
    ]
];
const TO = [
    [
        0,
        0
    ],
    [
        1,
        0
    ],
    [
        1,
        1
    ],
    [
        0,
        1
    ]
];
function findRails({ facts, plan }) {
    const places = new Map();
    for (const cell of facts.world.floors.keys()){
        const floor = facts.floorAt.get(cell);
        if (floor !== undefined) places.set(cell, floor);
    }
    const built = (cell)=>{
        const under = below(cell);
        return under !== NO_CELL && facts.kinds.has(under);
    };
    for (const f of plan.features){
        if (f.type !== 'door' || f.cell === undefined) continue;
        const outside = f.dir === undefined ? f.cell : neighbor(f.cell, f.dir);
        if (outside !== NO_CELL && !places.has(outside) && built(outside)) places.set(outside, f.structure);
    }
    for (const [cell, kind] of facts.kinds){
        if (kind !== 'stairs') continue;
        const ahead = neighbor(cell, facts.world.blocks.get(cell)?.rot ?? 0);
        const head = ahead === NO_CELL ? NO_CELL : above(ahead);
        const stairs = facts.structureAt.get(cell);
        if (head !== NO_CELL && stairs !== undefined && !places.has(head) && built(head)) places.set(head, stairs);
    }
    const railed = new Set();
    for (const f of plan.features)if (f.type === 'railing' && f.cell !== undefined && f.dir !== undefined) railed.add(`${f.cell}:${f.dir}`);
    const rails = [];
    for (const cell of [
        ...places.keys()
    ].sort((a, b)=>a - b)){
        if (keyY(cell) < FENCE.drop) continue;
        if (!standable(facts, cell)) continue;
        const kind = facts.kinds.get(cell);
        if (kind === 'fence' || kind === 'wall' || kind === 'stairs') continue;
        const under = below(cell);
        if (under !== NO_CELL && facts.kinds.get(under) === 'house') continue;
        const sides = dropSides(facts, cell);
        if (sides.length === 0) continue;
        const variant = railVariantAt(facts, cell);
        for (const dir of sides){
            if (railed.has(`${cell}:${dir}`)) continue;
            rails.push({
                cell,
                dir,
                structure: places.get(cell),
                variant,
                from: 1,
                to: 1
            });
        }
    }
    joinRailEnds(rails);
    return rails;
}
export function joinRailEnds(rails) {
    const corner = (r, at)=>`${keyY(r.cell)}:${keyX(r.cell) + at[r.dir][0]}:${keyZ(r.cell) + at[r.dir][1]}`;
    const starting = new Map();
    for (const r of rails){
        const k = corner(r, FROM);
        const list = starting.get(k);
        if (list) list.push(r);
        else starting.set(k, [
            r
        ]);
    }
    for (const r of rails){
        const next = starting.get(corner(r, TO)) ?? [];
        const straight = next.find((o)=>o.dir === r.dir);
        const outer = next.find((o)=>o.cell === r.cell && o.dir === turn(r.dir, 3));
        const inner = next.find((o)=>o.cell !== r.cell && o.dir === turn(r.dir, 1));
        if (straight) {
            r.to = 6;
            straight.from = 0;
        } else if (outer) {
            r.to = 2;
            outer.from = 3;
        } else if (inner) {
            r.to = 4;
            inner.from = 5;
        }
    }
}
export default defineRule({
    id: 'J19.edge-railing',
    part: 'joinery',
    tier: 1,
    priority: 810,
    about: 'Reads: floors, door features, stairs, terrain and blocks beside each. Emits: railing features on edges with a drop of 2 or more, except where an edge piece stands.',
    find (ctx) {
        return findRails(ctx).map((r)=>({
                anchor: r.cell,
                key: r.dir,
                structure: r.structure,
                data: r
            }));
    },
    apply (c, out) {
        const r = c.data;
        out.feature({
            type: 'railing',
            structure: r.structure,
            cell: r.cell,
            dir: r.dir,
            variant: r.variant,
            params: {
                from: r.from,
                to: r.to
            }
        });
    }
});
