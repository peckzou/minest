import { columnIndex, edgeCells, edgeOf, key, keyX, keyY, keyZ, neighbor, NO_CELL, opposite, turn } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { cellInfo } from '../../resolve/facts/cell.fact.js';
import { theatreOf } from './R-M09.theatre.rule.js';
import { chapels, grassYard, isChurchyard } from './churchyard.lib.js';
import { riverAt } from './river.lib.js';
import { schoolYard } from './R-H21.schoolhouse.rule.js';
export default defineRule({
    id: 'R-H98.structure-props',
    part: 'decoration',
    tier: 2,
    priority: 896,
    about: 'Reads: the roles of discovery round 1 (theatre, stoa, barn, smithy, warehouse, watermill, churchyard; chapels for bare-grass yards), J20 gates, main doors, the mill race, river water. Emits: structure-prop props, role-prop carts and sacks, the water-wheel actor. Claims: the floor slots they stand on.',
    find (ctx) {
        const { plan } = ctx;
        const out = [];
        const add = (anchor, structure, key, variant, at, claim)=>{
            out.push({
                anchor,
                structure,
                key,
                data: {
                    variant,
                    at,
                    claim
                }
            });
        };
        const info = cellInfo(ctx.facts);
        const free = (cell)=>cell !== NO_CELL && !ctx.facts.kinds.has(cell) && info.at(cell).standable && ctx.facts.world.floors.get(cell) !== 'garden';
        const yard = (id)=>{
            const door = (plan.featuresByStructure.get(id) ?? []).find((f)=>f.type === 'door' && f.params?.main === 1);
            if (!door || door.cell === undefined || door.dir === undefined || (door.params?.steps ?? 0) > 0) return null;
            const cell = neighbor(door.cell, door.dir);
            return free(cell) ? {
                cell,
                dir: door.dir
            } : null;
        };
        const CORNERS = {
            0: [
                'sw',
                'se',
                'nw',
                'ne'
            ],
            1: [
                'nw',
                'sw',
                'ne',
                'se'
            ],
            2: [
                'nw',
                'ne',
                'sw',
                'se'
            ],
            3: [
                'ne',
                'se',
                'nw',
                'sw'
            ]
        };
        const yards = [];
        for (const [id, { role }] of plan.roles)if (role === 'churchyard') yards.push({
            id,
            cells: [
                ...plan.structures.get(id).cells
            ]
        });
        for (const { chapel, steeple } of chapels(plan)){
            const church = new Set(steeple === null ? [
                chapel
            ] : [
                chapel,
                steeple
            ]);
            const seen = new Set(yards.flatMap((y)=>y.cells));
            for (const id of church){
                for (const c of plan.structures.get(id).cells){
                    for (const d of [
                        0,
                        1,
                        2,
                        3
                    ]){
                        const n = neighbor(c, d);
                        if (n === NO_CELL || seen.has(n)) continue;
                        const cells = grassYard(ctx.facts, n);
                        if (!cells) continue;
                        for (const k of cells)seen.add(k);
                        if (isChurchyard(ctx.facts, cells, church)) yards.push({
                            id: chapel,
                            cells
                        });
                    }
                }
            }
        }
        for (const yard of yards){
            const inYard = new Set(yard.cells);
            const x0 = Math.min(...yard.cells.map(keyX));
            const graves = yard.cells.filter((c)=>!ctx.facts.kinds.has(c) && (keyX(c) - x0) % 2 === 0);
            const church = plan.structures.get(yard.id);
            const cx = church.cells.reduce((a, c)=>a + keyX(c), 0) / church.cells.length, cz = church.cells.reduce((a, c)=>a + keyZ(c), 0) / church.cells.length;
            const far = [
                ...yard.cells
            ].filter((c)=>!ctx.facts.kinds.has(c)).sort((a, b)=>Math.hypot(keyX(b) - cx, keyZ(b) - cz) - Math.hypot(keyX(a) - cx, keyZ(a) - cz) || a - b)[0];
            const crossAt = graves.length >= 3 ? graves[Math.floor(graves.length / 2)] : undefined;
            for (const c of graves){
                if (c === far) continue;
                if (c === crossAt) {
                    add(c, yard.id, `cross${c}`, 'cross', {
                        cell: c,
                        pos: 'c',
                        face: 1
                    }, slot.floor(c, 'c'));
                    continue;
                }
                for (const pos of [
                    'nw',
                    'sw'
                ])add(c, yard.id, `stone${c}${pos}`, 'headstone', {
                    cell: c,
                    pos,
                    face: 1
                }, slot.floor(c, pos));
            }
            if (far !== undefined) add(far, yard.id, `yew${far}`, 'yew', {
                cell: far,
                pos: 'c'
            }, slot.floor(far, 'c'));
            for (const f of plan.features){
                if (f.type !== 'gate') continue;
                if (f.cell !== undefined) {
                    const inner = [
                        0,
                        1,
                        2,
                        3
                    ].find((d)=>inYard.has(neighbor(f.cell, d)));
                    if (inner === undefined) continue;
                    add(f.cell, yard.id, `lych${f.cell}`, 'lychgate', {
                        cell: f.cell,
                        pos: 'c',
                        face: opposite(inner)
                    }, slot.custom('lychgate', f.cell));
                } else if (f.edge !== undefined) {
                    const [a, b] = edgeCells(f.edge);
                    const touches = (c, not)=>inYard.has(c) || [
                            0,
                            1,
                            2,
                            3
                        ].some((d)=>neighbor(c, d) !== not && inYard.has(neighbor(c, d)));
                    const inside = touches(a, b) && !inYard.has(b) ? a : touches(b, a) ? b : NO_CELL;
                    if (inside === NO_CELL) continue;
                    const other = inside === a ? b : a;
                    const d = [
                        0,
                        1,
                        2,
                        3
                    ].find((k)=>neighbor(inside, k) === other);
                    out.push({
                        anchor: inside,
                        structure: yard.id,
                        key: `lych-e${f.edge}`,
                        data: {
                            variant: 'lychgate',
                            at: {
                                cell: inside,
                                pos: 'c',
                                face: d
                            },
                            claim: slot.custom('lychgate', inside, d),
                            edge: 1
                        }
                    });
                }
            }
        }
        for (const [id, { role }] of plan.roles){
            if (role === 'schoolhouse') {
                const yardCells = schoolYard(ctx.facts, plan.structures.get(id)).filter(free);
                const fenced = (c)=>[
                        0,
                        1,
                        2,
                        3
                    ].some((d)=>{
                        const e = edgeOf(c, d);
                        const k = ctx.facts.kinds.get(neighbor(c, d));
                        return e !== NO_CELL && ctx.facts.world.edges.has(e) || k === 'fence' || k === 'wall';
                    });
                const inner = yardCells.filter(fenced);
                const pool = inner.length > 0 ? inner : yardCells;
                const at = pool[Math.floor(pool.length / 2)];
                if (at !== undefined) add(at, id, 'hopscotch', 'hopscotch', {
                    cell: at,
                    pos: 'c'
                }, slot.floor(at, 'c'));
            } else if (role === 'stoa') {
                const s = plan.structures.get(id);
                const tags = plan.tags.get(id);
                const front = tags?.has('stoa:n') ? 0 : tags?.has('stoa:e') ? 1 : tags?.has('stoa:w') ? 3 : 2;
                const back = opposite(front);
                const lowest = Math.min(...s.cells.map(keyY));
                const row = s.cells.filter((c)=>keyY(c) === lowest).filter((c)=>!s.cells.includes(neighbor(c, back)));
                row.sort((a, b)=>a - b).forEach((c, i)=>{
                    if (i % 2 === 1) return;
                    const cell = key(keyX(c), ctx.facts.terrain.height[columnIndex(keyX(c), keyZ(c))], keyZ(c));
                    if (keyY(cell) >= keyY(c) || !free(cell)) return;
                    add(cell, id, `booth${cell}`, 'crates', {
                        cell,
                        pos: 'c',
                        face: front
                    }, slot.floor(cell, 'c'));
                });
            } else if (role === 'smithy') {
                const forge = (plan.featuresByStructure.get(id) ?? []).find((f)=>f.type === 'forge-front');
                if (forge && forge.cell !== undefined && forge.dir !== undefined) {
                    const out1 = neighbor(forge.cell, forge.dir);
                    if (free(out1)) add(out1, id, 'anvil', 'anvil', {
                        cell: out1,
                        pos: 'c',
                        face: opposite(forge.dir)
                    }, slot.floor(out1, 'c'));
                }
                const y = yard(id);
                if (y) add(y.cell, id, 'hitching', 'hitching', {
                    cell: y.cell,
                    pos: CORNERS[y.dir][3],
                    face: y.dir
                }, slot.floor(y.cell, CORNERS[y.dir][3]));
            } else if (role === 'warehouse') {
                const doors = (plan.featuresByStructure.get(id) ?? []).find((f)=>f.type === 'loading-doors');
                const at = doors ? (plan.socketsByOwner.get(doors.id) ?? []).find((k)=>k.type === 'loading-door') : undefined;
                if (at) add(at.cell, id, 'crates', 'crates', {
                    socket: at.id
                }, slot.socket(at.id));
            } else if (role === 'watermill') {
                const race = (plan.featuresByStructure.get(id) ?? []).find((f)=>f.type === 'mill-race');
                const hub = race ? (plan.socketsByOwner.get(race.id) ?? []).find((k)=>k.type === 'wheel-hub') : undefined;
                if (race && hub && race.cell !== undefined && race.dir !== undefined) {
                    add(race.cell, id, 'wheel', 'wheel', {
                        socket: hub.id
                    }, slot.socket(hub.id));
                    const dir = race.dir;
                    const water = neighbor(race.cell, dir);
                    for (const side of [
                        turn(dir, 3),
                        turn(dir, 1)
                    ]){
                        const start = neighbor(water, side);
                        if (start === NO_CELL) continue;
                        const base = key(keyX(start), 0, keyZ(start));
                        if (!riverAt(ctx.facts.terrain, keyX(start), keyZ(start)) || ctx.facts.kinds.has(key(keyX(start), 0, keyZ(start)))) continue;
                        let span = 0;
                        for(let c = start; c !== NO_CELL && span < 5 && riverAt(ctx.facts.terrain, keyX(c), keyZ(c)); c = neighbor(c, dir))span++;
                        out.push({
                            anchor: base,
                            structure: id,
                            key: 'weir',
                            data: {
                                variant: 'weir',
                                at: {
                                    cell: base,
                                    pos: 'c',
                                    face: dir
                                },
                                claim: slot.custom('weir', id),
                                span
                            }
                        });
                        break;
                    }
                }
                const y = yard(id);
                if (y) add(y.cell, id, 'sacks', 'sacks', {
                    cell: y.cell,
                    pos: CORNERS[y.dir][0],
                    face: y.dir
                }, slot.floor(y.cell, CORNERS[y.dir][0]));
            } else if (role === 'barn') {
                const y = yard(id);
                if (!y) continue;
                const [a, , , d] = CORNERS[y.dir];
                add(y.cell, id, 'hay', 'hay', {
                    cell: y.cell,
                    pos: a,
                    face: y.dir
                }, slot.floor(y.cell, a));
                if (plan.tags.get(id)?.has('farmstead')) add(y.cell, id, 'cart', 'cart', {
                    cell: y.cell,
                    pos: d,
                    face: y.dir
                }, slot.floor(y.cell, d));
            } else if (role === 'theatre') {
                const t = theatreOf(plan.structures.get(id), plan);
                if (!t) continue;
                const along = (c)=>(t.facing === 0 || t.facing === 2 ? keyZ(c) : keyX(c)) * (t.facing === 0 || t.facing === 3 ? -1 : 1);
                const far = Math.max(...t.stage.map(along));
                const row = t.stage.filter((c)=>along(c) === far).sort((a, b)=>a - b);
                const face = opposite(t.facing);
                const mid = row[Math.floor((row.length - 1) / 2)];
                add(mid, id, 'backdrop', 'backdrop', {
                    cell: mid,
                    pos: 'c',
                    face
                }, slot.floor(mid, 'c'));
                if (row.length >= 3) {
                    for (const end of [
                        row[0],
                        row[row.length - 1]
                    ])add(end, id, `brazier${end}`, 'brazier', {
                        cell: end,
                        pos: 'c',
                        face
                    }, slot.floor(end, 'c'));
                }
            }
        }
        return out;
    },
    claims: (c)=>[
            c.data.claim
        ],
    apply (c, out) {
        const v = c.data.variant;
        if (v === 'cart' || v === 'sacks') out.prop({
            type: 'role-prop',
            variant: v,
            at: c.data.at
        });
        else if (v === 'wheel') out.actor({
            type: 'water-wheel',
            at: c.data.at,
            home: c.structure
        });
        else {
            const params = {
                ...c.data.span !== undefined ? {
                    span: c.data.span
                } : {},
                ...c.data.edge !== undefined ? {
                    edge: c.data.edge
                } : {}
            };
            out.prop({
                type: 'structure-prop',
                variant: v,
                at: c.data.at,
                ...Object.keys(params).length ? {
                    params
                } : {}
            });
        }
    }
});
