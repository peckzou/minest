import { above, keyX, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { gardens } from '../../resolve/facts/gardens.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { usableDoors } from '../../resolve/nav.js';
import { PEOPLE } from '../../style/people.js';
import { findCastles } from './castle.lib.js';
import { navOf, steps } from './people.lib.js';
export function lampRound(ctx, nav) {
    const stops = [];
    const socketCell = new Map();
    for (const s of ctx.plan.sockets)socketCell.set(s.id, s.cell);
    for (const s of ctx.dressing?.sockets ?? [])socketCell.set(s.id, s.cell);
    for (const p of ctx.dressing?.props ?? []){
        if (p.type !== 'lamp') continue;
        const at = 'cell' in p.at ? p.at.cell : 'socket' in p.at ? socketCell.get(p.at.socket) : undefined;
        if (at === undefined) continue;
        const near = [
            at,
            above(at),
            ...[
                0,
                1,
                2,
                3
            ].map((d)=>neighbor(at, d))
        ];
        const cell = near.find((c)=>c !== NO_CELL && nav.nodeAt.has(c));
        if (cell !== undefined) stops.push({
            cell,
            lamp: p.id
        });
    }
    if (stops.length === 0) return stops;
    const square = [
        ...plazas(ctx.facts).list
    ].sort((a, b)=>b.area - a.area || a.id - b.id)[0];
    const street = [
        ...streets(ctx.facts).list
    ].sort((a, b)=>b.length - a.length || a.id - b.id)[0];
    const heart = square ? square.cells[square.cells.length >> 1] : street ? street.cells[street.cells.length >> 1] : stops.reduce((a, b)=>b.cell < a.cell ? b : a).cell;
    stops.sort((a, b)=>steps(a.cell, heart) - steps(b.cell, heart) || a.cell - b.cell || (a.lamp < b.lamp ? -1 : 1));
    const part = nav.part[nav.nodeAt.get(stops[0].cell)];
    for(let i = stops.length - 1; i >= 0; i--)if (nav.part[nav.nodeAt.get(stops[i].cell)] !== part) stops.splice(i, 1);
    stops.length = Math.min(stops.length, Math.max(1, Math.round(PEOPLE.lampRound)));
    stops.reverse();
    const round = [
        stops.shift()
    ];
    while(stops.length > 0){
        const from = round[round.length - 1].cell;
        let best = 0;
        for(let i = 1; i < stops.length; i++)if (steps(from, stops[i].cell) < steps(from, stops[best].cell)) best = i;
        round.push(stops.splice(best, 1)[0]);
    }
    return round;
}
export default defineRule({
    id: 'L23.jobs',
    part: 'life',
    tier: 2,
    priority: 770,
    about: 'Reads: roles (shop, mill-house, keep, steeple, campanile, chapel), lighthouses, windmills, stalls, gardens, fishing spots, lamp props, the walking graph. ' + 'Emits: workplace sockets, one or more per job.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const { facts, plan, seed } = ctx;
        const garrisoned = new Set(findCastles(plan, nav).filter((c)=>c.gate !== null && c.wallCells > 0).flatMap((c)=>c.structures));
        const out = [];
        const add = (cell, data)=>{
            if (cell !== NO_CELL && nav.nodeAt.has(cell)) out.push({
                anchor: cell,
                key: `${data.job}|${data.order}|${data.ref}|${data.structure ?? ''}`,
                data
            });
        };
        const doorOf = (s)=>usableDoors(nav, s)[0];
        const atDoor = (job, s, order = 0)=>{
            const door = doorOf(s);
            if (door) add(nav.nodes[door.node].cell, {
                job,
                order,
                ref: '',
                structure: s,
                ...door.dir !== undefined ? {
                    dir: door.dir
                } : {}
            });
        };
        const structures = [
            ...facts.structures.values()
        ].sort((a, b)=>a.id - b.id);
        const windmills = structures.filter((s)=>s.kind === 'windmill' && doorOf(s.id));
        for (const s of structures){
            const role = plan.roles.get(s.id)?.role;
            if (role === 'shop') atDoor(hash(seed, 'baker', s.id) % 3 === 0 ? 'baker' : 'shopkeeper', s.id);
            else if (role === 'mill-house') {
                const door = doorOf(s.id);
                const mill = door && [
                    ...windmills
                ].sort((a, b)=>steps(a.cells[0], door.cell) - steps(b.cells[0], door.cell) || a.id - b.id)[0];
                if (door && mill && nav.part[doorOf(mill.id).node] === nav.part[door.node]) {
                    atDoor('miller', s.id, 0);
                    const md = doorOf(mill.id);
                    add(nav.nodes[md.node].cell, {
                        job: 'miller',
                        order: 1,
                        ref: String(mill.id),
                        structure: s.id,
                        ...md.dir !== undefined ? {
                            dir: md.dir
                        } : {}
                    });
                }
            } else if (s.kind === 'lighthouse') atDoor('keeper', s.id);
            else if (role === 'steeple' || role === 'campanile') atDoor('bell-ringer', s.id);
            else if (role === 'keep' && !garrisoned.has(s.id)) {
                const top = s.cells.map((c)=>above(c)).filter((c)=>c !== NO_CELL && nav.nodeAt.has(c) && nav.nodes[nav.nodeAt.get(c)].rot === undefined);
                if (top.length === 0) continue;
                let a = top[0], b = top[0];
                for (const c of top)for (const d of top)if (steps(c, d) > steps(a, b)) [a, b] = [
                    c,
                    d
                ];
                add(a, {
                    job: 'guard',
                    order: 0,
                    ref: '',
                    structure: s.id
                });
                if (b !== a) add(b, {
                    job: 'guard',
                    order: 1,
                    ref: '',
                    structure: s.id
                });
            } else if (s.kind === 'stall') {
                const tags = plan.tags.get(s.id);
                const front = [
                    'front:n',
                    'front:e',
                    'front:s',
                    'front:w'
                ].findIndex((t)=>tags?.has(t));
                if (front >= 0) add(neighbor(s.cells[0], opposite(front)), {
                    job: 'vendor',
                    order: 0,
                    ref: '',
                    structure: s.id,
                    dir: front
                });
            }
        }
        for (const s of structures){
            if (plan.roles.get(s.id)?.role !== 'chapel') continue;
            const near = out.some((o)=>o.data.job === 'bell-ringer' && steps(o.anchor, s.cells[0]) <= 3);
            if (!near) atDoor('bell-ringer', s.id);
        }
        for (const g of gardens(facts).list){
            if (g.area < 4) continue;
            const cells = g.cells.filter((c)=>nav.nodeAt.has(c) && !facts.kinds.has(c) && !nav.nodes[nav.nodeAt.get(c)].clutter).sort((a, b)=>hash(seed, 'gardener', a) - hash(seed, 'gardener', b) || a - b);
            if (cells[0] !== undefined) add(cells[0], {
                job: 'gardener',
                order: 0,
                ref: '',
                structure: g.id
            });
        }
        const fished = new Set();
        for (const s of socketsOfType(facts, 'fishing-spot')){
            if (s.structure === undefined || fished.has(s.structure) || facts.structures.get(s.structure)?.kind !== 'dock') continue;
            const cell = nav.nodeAt.has(s.cell) ? s.cell : above(s.cell);
            if (cell === NO_CELL || !nav.nodeAt.has(cell)) continue;
            fished.add(s.structure);
            add(cell, {
                job: 'fisher',
                order: 0,
                ref: '',
                structure: s.structure,
                ...s.dir !== undefined ? {
                    dir: s.dir
                } : {}
            });
        }
        lampRound(ctx, nav).forEach((stop, order)=>add(stop.cell, {
                job: 'lamplighter',
                order,
                ref: stop.lamp
            }));
        return out.sort((a, b)=>a.anchor - b.anchor || keyX(a.anchor) - keyX(b.anchor) || keyZ(a.anchor) - keyZ(b.anchor));
    },
    apply (c, out) {
        const d = c.data;
        out.socket({
            type: 'workplace',
            cell: c.anchor,
            name: `${d.job}|${d.order}|${d.ref}`,
            ...d.dir !== undefined ? {
                dir: d.dir
            } : {},
            ...d.structure !== undefined ? {
                structure: d.structure
            } : {}
        });
    }
});
