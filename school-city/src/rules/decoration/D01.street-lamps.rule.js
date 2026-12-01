import { keyX, keyZ, opposite } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { clearways, cornerPos, edgePos } from './clearways.fact.js';
import { countryside } from '../urban/countryside.fact.js';
import { townEdge } from '../urban/town-edge.fact.js';
import { onGround } from './lib.js';
import { streetEnds } from './street-ends.fact.js';
function near(street, from, steps) {
    const seen = new Set([
        from
    ]);
    let frontier = [
        from
    ];
    for(let k = 0; k < steps; k++){
        const next = [];
        for (const c of frontier){
            for (const l of street.links.get(c) ?? []){
                if (!seen.has(l.cell)) {
                    seen.add(l.cell);
                    next.push(l.cell);
                }
            }
        }
        frontier = next;
    }
    return [
        ...seen
    ];
}
export function lampCells(street, clear) {
    const every = Math.max(2, Math.round(DRESSING.lampEvery));
    const gap = Math.max(0, Math.round(DRESSING.lampGap));
    const chosen = new Map();
    const tooClose = (c, steps)=>near(street, c, steps).some((n)=>chosen.has(n));
    const ways = (c)=>DIRS.filter((d)=>clear.walked(c, edgePos(d))).length;
    for (const c of street.junctions)if (!tooClose(c, gap)) chosen.set(c, 'junction');
    for (const c of street.deadEnds)if (ways(c) <= 1 && !tooClose(c, gap)) chosen.set(c, 'end');
    for (const [phase, clear2] of [
        [
            0,
            Math.max(gap, 1)
        ],
        [
            Math.floor(every / 2),
            Math.max(gap, 1) + 1
        ]
    ]){
        for (const c of street.cells){
            const links = street.links.get(c)?.length ?? 0;
            if (links !== 2 || chosen.has(c)) continue;
            if ((keyX(c) + (every - 1) * keyZ(c)) % every !== phase) continue;
            if (!tooClose(c, clear2)) chosen.set(c, 'run');
        }
    }
    return new Map([
        ...chosen
    ].sort((a, b)=>a[0] - b[0]));
}
export function lampSlots(street, cell, spot) {
    const linked = new Set((street.links.get(cell) ?? []).map((l)=>l.dir));
    const open = DIRS.filter((d)=>!linked.has(d));
    const x = keyX(cell), z = keyZ(cell);
    const every = Math.max(2, Math.round(DRESSING.lampEvery));
    const flip = (Math.floor((x + (every - 1) * z) / every) & 1) === 1;
    const corners = (from)=>{
        const all = [
            'ne',
            'se',
            'sw',
            'nw'
        ];
        return [
            0,
            1,
            2,
            3
        ].map((i)=>all[(i + from) % 4]);
    };
    if (spot === 'junction') {
        return [
            ...open.map(edgePos),
            ...corners((x * 7 + z * 13) % 4)
        ];
    }
    if (spot === 'end') {
        const from = [
            ...linked
        ][0];
        if (from === undefined) return [];
        const ahead = opposite(from);
        const left = (ahead + 3) % 4, right = (ahead + 1) % 4;
        const sides = flip ? [
            right,
            left
        ] : [
            left,
            right
        ];
        return [
            edgePos(ahead),
            ...sides.map(edgePos),
            cornerPos(ahead, sides[0]),
            cornerPos(ahead, sides[1])
        ];
    }
    if (open.length === 2 && open[0] === opposite(open[1])) {
        const [a, b] = flip ? [
            open[1],
            open[0]
        ] : [
            open[0],
            open[1]
        ];
        const along = [
            ...linked
        ];
        return [
            edgePos(a),
            edgePos(b),
            ...along.map((d)=>cornerPos(a, d)),
            ...along.map((d)=>cornerPos(b, d))
        ];
    }
    if (open.length === 2) {
        return [
            cornerPos(open[0], open[1]),
            edgePos(open[0]),
            edgePos(open[1])
        ];
    }
    return open.map(edgePos);
}
export default defineRule({
    id: 'D01.street-lamps',
    part: 'decoration',
    tier: 1,
    priority: 990,
    about: 'Reads: streets (junctions, dead ends, links), clearways, countryside (no lamps out in the country). Claims: the floor slot of each lamp, one lamp per cell.',
    find ({ facts }) {
        const clear = clearways(facts);
        const edge = townEdge(facts);
        const views = streetEnds(facts).views;
        const country = countryside(facts);
        const out = [];
        for (const street of streets(facts).list){
            if (street.length < DRESSING.lampStreet) continue;
            for (const [cell, spot] of lampCells(street, clear)){
                if (!onGround(facts, cell)) continue;
                if (country.isCountry(cell)) continue;
                const ahead = edge.byEnd.get(cell)?.dir ?? views.get(cell);
                const slots = lampSlots(street, cell, spot).filter((pos)=>clear.free(cell, pos) && clear.headroom(cell, pos) && !(ahead !== undefined && pos.includes('nesw'[ahead])));
                for (const pos of [
                    ...slots.filter((p)=>!clear.againstWall(cell, p)),
                    ...slots.filter((p)=>clear.againstWall(cell, p))
                ]){
                    out.push({
                        anchor: cell,
                        key: pos,
                        data: {
                            pos
                        }
                    });
                }
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.anchor, c.data.pos),
            slot.custom('D01', c.anchor)
        ],
    apply (c, out, { rand }) {
        const lamp = out.prop({
            type: 'lamp',
            variant: 'post',
            at: {
                cell: c.anchor,
                pos: c.data.pos
            },
            params: {
                look: Math.floor(rand('look') * 1000)
            }
        });
        out.socket({
            type: 'lamp-head',
            owner: lamp,
            cell: c.anchor
        });
    }
});
