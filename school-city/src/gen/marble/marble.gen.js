import { above, below, CELL_H, columnIndex, DIR4, inColumnBounds, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { compose, rotationY, translation } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { defineGenerator, placeFeature } from '../api.js';
import { faceFrame, featureFrame } from '../frames.js';
import { MeshBuilder, PATTERN } from '../mesh.js';
import { MONUMENTS } from '../../style/monuments.js';
import { PALETTE, RAMPS, rampColor } from '../../style/palette.js';
import { ownSockets } from '../../parts/monuments/kit.js';
import { bollard, pedestal, pediment, quayStair } from '../../parts/monuments/marble-parts.js';
import { arrowSlit, slitWindow, towerDoor } from '../../parts/monuments/openings.js';
import { obelisk, victoryColumn } from '../../parts/structures/obelisk.js';
import { drawPavilion, pavilionLayout } from './pavilion.js';
const FACE = [
    'n',
    'e',
    's',
    'w'
];
const TOP_LIFT = 0.008;
const liftOf = (c)=>c.topOpen && c.banked ? TOP_LIFT : 0;
const COPING = 0.07;
export function marbleCells(s, plan, carved = new Map()) {
    const mine = new Set(s.cells);
    const height = (x, z)=>inColumnBounds(x, z) ? plan.terrain.height[columnIndex(x, z)] : 0;
    return s.cells.map((cell)=>{
        const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
        const up = above(cell);
        const down = below(cell);
        const onGround = height(x, z) === y && !mine.has(down);
        const open = [], grounded = [], flush = [], against = [], bank = [];
        for(let d = 0; d < 4; d = d + 1){
            const n = neighbor(cell, d);
            const nh = n === NO_CELL ? 0 : height(keyX(n), keyZ(n));
            const steps = n === NO_CELL ? undefined : carved.get(n);
            const beside = steps !== undefined && steps !== d && carved.get(cell) !== steps;
            open.push(n === NO_CELL || !mine.has(n) || beside);
            grounded.push(onGround && n !== NO_CELL && !mine.has(n) && nh === y);
            flush.push(n !== NO_CELL && !mine.has(n) && nh === y + 1);
            bank.push(n !== NO_CELL && !mine.has(n) && nh >= y + 1);
            against.push(n !== NO_CELL && !mine.has(n) && !beside && plan.kinds.get(n) === 'marble');
        }
        return {
            cell,
            open,
            topOpen: up === NO_CELL || !mine.has(up),
            walkable: up === NO_CELL || !plan.kinds.has(up),
            grounded,
            flush,
            against,
            bank,
            banked: bank.some((v)=>v)
        };
    });
}
function stoaRoof(b, s, roof, stone, tags) {
    const mine = new Set(s.cells);
    const tops = s.cells.filter((c)=>!mine.has(above(c)));
    const xs = tops.map(keyX), zs = tops.map(keyZ);
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, z0 = Math.min(...zs), z1 = Math.max(...zs) + 1;
    const y = (keyY(tops[0]) + 1) * CELL_H + 0.002;
    const eave = 0.1;
    const front = tags?.has('stoa:n') ? 0 : tags?.has('stoa:e') ? 1 : tags?.has('stoa:w') ? 3 : 2;
    const rise = 0.42;
    const ax0 = x0 - eave, ax1 = x1 + eave, az0 = z0 - eave, az1 = z1 + eave;
    const h = (x, z)=>{
        const t = front === 0 ? (az1 - z) / (az1 - az0) : front === 2 ? (z - az0) / (az1 - az0) : front === 3 ? (ax1 - x) / (ax1 - ax0) : (x - ax0) / (ax1 - ax0);
        return y + rise * t;
    };
    const p = (x, z, lift = 0)=>[
            x,
            h(x, z) + lift,
            z
        ];
    b.with({
        color: roof,
        pattern: PATTERN.shingles,
        ink: 'roof'
    }, ()=>{
        const t = 0.05;
        b.quad(p(ax0, az1, t), p(ax1, az1, t), p(ax1, az0, t), p(ax0, az0, t));
        b.quad(p(ax0, az0), p(ax1, az0), p(ax1, az1), p(ax0, az1));
        const edge = (a, c)=>void b.quad(p(a[0], a[1]), p(c[0], c[1]), p(c[0], c[1], t), p(a[0], a[1], t));
        edge([
            ax0,
            az1
        ], [
            ax1,
            az1
        ]);
        edge([
            ax1,
            az0
        ], [
            ax0,
            az0
        ]);
        edge([
            ax1,
            az1
        ], [
            ax1,
            az0
        ]);
        edge([
            ax0,
            az0
        ], [
            ax0,
            az1
        ]);
    });
    b.with({
        color: stone,
        pattern: PATTERN.marble,
        ink: 'cheeks'
    }, ()=>{
        if (front === 0 || front === 2) {
            for (const [x, sgn] of [
                [
                    x0,
                    -1
                ],
                [
                    x1,
                    1
                ]
            ]){
                const pts = [
                    [
                        x,
                        y,
                        z0
                    ],
                    [
                        x,
                        y,
                        z1
                    ],
                    [
                        x,
                        h(x, z1) - 0.01,
                        z1
                    ],
                    [
                        x,
                        h(x, z0) - 0.01,
                        z0
                    ]
                ];
                b.polygon(sgn > 0 ? pts : [
                    ...pts
                ].reverse());
            }
        } else {
            for (const [z, sgn] of [
                [
                    z0,
                    -1
                ],
                [
                    z1,
                    1
                ]
            ]){
                const pts = [
                    [
                        x1,
                        y,
                        z
                    ],
                    [
                        x0,
                        y,
                        z
                    ],
                    [
                        x0,
                        h(x0, z) - 0.01,
                        z
                    ],
                    [
                        x1,
                        h(x1, z) - 0.01,
                        z
                    ]
                ];
                b.polygon(sgn > 0 ? pts : [
                    ...pts
                ].reverse());
            }
        }
    });
}
export function pavilionOf(s, plan) {
    const hs = s.cells.map((c)=>plan.terrain.height[columnIndex(keyX(c), keyZ(c))]);
    return pavilionLayout({
        cells: s.cells.map((c)=>[
                keyX(c),
                keyZ(c)
            ]),
        ground: Math.max(...hs),
        low: Math.min(...hs),
        level: Math.min(...s.cells.map(keyY))
    });
}
export default defineGenerator({
    kind: 'marble',
    build (s, plan, parts) {
        const b = new MeshBuilder({
            ink: s.id
        });
        const anchors = {};
        const stone = rampColor('marble', s.color);
        const role = plan.roles.get(s.id)?.role;
        const paved = plan.tags.get(s.id)?.has('top:paved') ?? false;
        const features = plan.featuresByStructure.get(s.id) ?? [];
        if (role === 'plinth' && s.cells.length === 1) {
            const c = s.cells[0];
            b.at(translation(keyX(c) + 0.5, keyY(c) * CELL_H, keyZ(c) + 0.5), ()=>pedestal(b, stone));
            for (const sock of plan.sockets){
                if (sock.structure === s.id && sock.owner === undefined && sock.type === 'statue-base') anchors[sock.id] = translation(keyX(c) + 0.5, (keyY(c) + 1) * CELL_H, keyZ(c) + 0.5);
            }
            for (const f of features){
                const at = featureFrame(f);
                if (at) placeFeature(b, anchors, f, at, {
                    plan,
                    structure: s,
                    parts
                });
            }
            return {
                mesh: b.build(),
                anchors
            };
        }
        if (role === 'bandstand') {
            const entries = features.filter((f)=>f.type === 'pavilion-floor' && f.dir !== undefined && f.cell !== undefined).map((f)=>({
                    cell: [
                        keyX(f.cell),
                        keyZ(f.cell)
                    ],
                    dir: f.dir
                }));
            const roof = RAMPS.roof[Math.floor(rand(s.seed, 'roof') * RAMPS.roof.length)];
            drawPavilion(b, pavilionOf(s, plan), {
                stone,
                shade: PALETTE.stoneShade,
                roof
            }, entries);
            return {
                mesh: b.build(),
                anchors
            };
        }
        if (role === 'obelisk') {
            const c = s.cells[0];
            const column = plan.tags.get(s.id)?.has('obelisk:column') ?? false;
            b.at(translation(keyX(c) + 0.5, keyY(c) * CELL_H, keyZ(c) + 0.5), ()=>(column ? victoryColumn : obelisk)(b, stone, s.cells.length * CELL_H));
            return {
                mesh: b.build(),
                anchors
            };
        }
        const carved = new Map();
        for (const f of features)if (f.type === 'broad-steps' && f.cell !== undefined && f.dir !== undefined) carved.set(f.cell, f.dir);
        const cells = marbleCells(s, plan, carved);
        const byCell = new Map(cells.map((c)=>[
                c.cell,
                c
            ]));
        const battlements = new Set();
        const stylobates = new Map();
        for (const f of features){
            if (f.type === 'battlement' && f.cell !== undefined && f.dir !== undefined) battlements.add(f.cell * 4 + f.dir);
            if (f.type === 'stylobate' && f.cell !== undefined) stylobates.set(f.cell, f.params?.depth ?? 1);
        }
        const temple = role === 'temple';
        const castle = role === 'keep' || role === 'gatehouse' || role === 'quay-wall';
        const wallPattern = castle ? PATTERN.stone : PATTERN.marble;
        const corniced = (c, d)=>MONUMENTS.marbleCornice > 0 && c.topOpen && c.open[d] && !c.against[d] && !c.flush[d] && !carved.has(c.cell) && !besideSteps(c.cell, d) && !battlements.has(c.cell * 4 + d);
        const besideSteps = (cell, d)=>{
            const n = neighbor(cell, d);
            return n !== NO_CELL && carved.has(n);
        };
        b.setColor(stone).setPattern(wallPattern).setInk('mass');
        for (const c of cells){
            const x = keyX(c.cell), y = keyY(c.cell) * CELL_H, z = keyZ(c.cell);
            const down = carved.get(c.cell);
            if (down !== undefined) {
                const n = role === 'theatre' ? 2 : 4, rise = CELL_H / n, run = 1 / n;
                const left = down + 3 & 3, right = down + 1 & 3;
                const sameFlight = (side)=>{
                    const o = neighbor(c.cell, side);
                    return o !== NO_CELL && carved.get(o) === down;
                };
                b.at(compose(translation(x + 0.5, y, z + 0.5), rotationY(Math.atan2(DIR4[down][0], DIR4[down][1]))), ()=>{
                    for(let i = 0; i < n; i++){
                        const z1 = 0.5 - i * run, z0 = z1 - run, y0 = i * rise, y1 = y0 + rise;
                        b.quad([
                            -0.5,
                            y0,
                            z1
                        ], [
                            0.5,
                            y0,
                            z1
                        ], [
                            0.5,
                            y1,
                            z1
                        ], [
                            -0.5,
                            y1,
                            z1
                        ]);
                        b.quad([
                            -0.5,
                            y1,
                            z1
                        ], [
                            0.5,
                            y1,
                            z1
                        ], [
                            0.5,
                            y1,
                            z0
                        ], [
                            -0.5,
                            y1,
                            z0
                        ]);
                    }
                    const profile = [
                        [
                            0.5,
                            0
                        ]
                    ];
                    for(let i = 0; i < n; i++)profile.push([
                        0.5 - i * run,
                        (i + 1) * rise
                    ], [
                        0.5 - (i + 1) * run,
                        (i + 1) * rise
                    ]);
                    profile.push([
                        -0.5,
                        0
                    ]);
                    if (c.open[left] && !sameFlight(left)) b.polygon(profile.map(([pz, py])=>[
                            0.5,
                            py,
                            pz
                        ]).reverse());
                    if (c.open[right] && !sameFlight(right)) b.polygon(profile.map(([pz, py])=>[
                            -0.5,
                            py,
                            pz
                        ]));
                });
                continue;
            }
            const top = y + CELL_H + liftOf(c);
            const rise = (d)=>top !== y + CELL_H && !c.bank[d] && !corniced(c, d);
            const low = FACE.filter((_, d)=>c.open[d] && !rise(d));
            const high = FACE.filter((_, d)=>c.open[d] && rise(d));
            if (low.length) b.box([
                x,
                y,
                z
            ], [
                x + 1,
                y + CELL_H,
                z + 1
            ], {
                only: low,
                bevelTop: c.topOpen && MONUMENTS.marbleCornice <= 0
            });
            if (high.length) b.box([
                x,
                y,
                z
            ], [
                x + 1,
                top,
                z + 1
            ], {
                only: high,
                bevelTop: c.topOpen && MONUMENTS.marbleCornice <= 0
            });
            if (!c.topOpen) continue;
            if (!(paved && c.walkable)) {
                b.box([
                    x,
                    y,
                    z
                ], [
                    x + 1,
                    top,
                    z + 1
                ], {
                    only: [
                        'top'
                    ]
                });
                continue;
            }
            const edge = (d)=>c.open[d] && !c.flush[d] && !besideSteps(c.cell, d);
            const x0 = x + (edge(3) ? COPING : 0), x1 = x + 1 - (edge(1) ? COPING : 0);
            const z0 = z + (edge(0) ? COPING : 0), z1 = z + 1 - (edge(2) ? COPING : 0);
            b.with({
                pattern: PATTERN.paving,
                color: PALETTE.plaza
            }, ()=>b.quad([
                    x0,
                    top,
                    z1
                ], [
                    x1,
                    top,
                    z1
                ], [
                    x1,
                    top,
                    z0
                ], [
                    x0,
                    top,
                    z0
                ]));
            if (edge(0)) b.quad([
                x,
                top,
                z0
            ], [
                x + 1,
                top,
                z0
            ], [
                x + 1,
                top,
                z
            ], [
                x,
                top,
                z
            ]);
            if (edge(2)) b.quad([
                x,
                top,
                z + 1
            ], [
                x + 1,
                top,
                z + 1
            ], [
                x + 1,
                top,
                z1
            ], [
                x,
                top,
                z1
            ]);
            if (edge(3)) b.quad([
                x,
                top,
                z1
            ], [
                x0,
                top,
                z1
            ], [
                x0,
                top,
                z0
            ], [
                x,
                top,
                z0
            ]);
            if (edge(1)) b.quad([
                x1,
                top,
                z1
            ], [
                x + 1,
                top,
                z1
            ], [
                x + 1,
                top,
                z0
            ], [
                x1,
                top,
                z0
            ]);
        }
        const endOf = (has, c, d, side)=>{
            if (has(c, side)) return 'corner';
            const along = neighbor(c.cell, side);
            const a = along === NO_CELL ? undefined : byCell.get(along);
            if (!a) return 'stop';
            if (has(a, d)) return 'on';
            const ahead = neighbor(along, d);
            const h = ahead === NO_CELL ? undefined : byCell.get(ahead);
            if (h) return has(h, side + 2 & 3) ? 'inner' : 'wall';
            return 'stop';
        };
        const band = (has, y0, h, reach, inset = 0)=>{
            for (const c of cells){
                const x = keyX(c.cell), y = keyY(c.cell) * CELL_H, z = keyZ(c.cell);
                for(let d = 0; d < 4; d = d + 1){
                    if (!has(c, d)) continue;
                    const l = endOf(has, c, d, d + 3 & 3), r = endOf(has, c, d, d + 1 & 3);
                    const faced = (e)=>e === 'stop' || (inset > 0 ? e === 'inner' || e === 'wall' : false) || e === 'corner' && inset === 0;
                    const skip = inset > 0 ? [
                        'bottom'
                    ] : [
                        'bottom',
                        'n'
                    ];
                    if (!faced(l)) skip.push('e');
                    if (!faced(r)) skip.push('w');
                    const yy = y0(c);
                    b.at(compose(translation(x + 0.5, y, z + 0.5), rotationY(Math.atan2(DIR4[d][0], DIR4[d][1]))), ()=>b.box([
                            -0.5 - (r === 'corner' ? reach : 0),
                            yy,
                            0.5 - inset
                        ], [
                            0.5 + (l === 'corner' ? reach : 0),
                            yy + h,
                            0.5 + reach
                        ], {
                            skip
                        }));
                }
            }
        };
        const onSide = (c, d, draw)=>{
            b.at(compose(translation(keyX(c.cell) + 0.5, keyY(c.cell) * CELL_H, keyZ(c.cell) + 0.5), rotationY(Math.atan2(DIR4[d][0], DIR4[d][1]))), draw);
        };
        const wallOn = (c, d)=>c.open[d] && !carved.has(c.cell);
        const out = MONUMENTS.marbleBaseOut, baseH = MONUMENTS.marbleBase;
        if (baseH > 0 && out > 0) {
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.none,
                ink: 'base'
            }, ()=>band((c, d)=>c.grounded[d] && !c.against[d] && !carved.has(c.cell), ()=>0, baseH, out));
        }
        const embattled = (c, d)=>battlements.has(c.cell * 4 + d);
        const corniceH = MONUMENTS.marbleCornice * (temple ? 1.5 : 1);
        if (corniceH > 0) {
            b.with({
                color: temple ? PALETTE.stoneShade : stone,
                pattern: PATTERN.none,
                ink: 'cornice'
            }, ()=>band(corniced, (c)=>CELL_H - corniceH + liftOf(c), corniceH, MONUMENTS.marbleCorniceOut));
        }
        if (MONUMENTS.marbleCourse > 0) {
            b.with({
                color: castle ? PALETTE.stoneShade : stone,
                pattern: PATTERN.none,
                ink: 'course'
            }, ()=>band((c, d)=>wallOn(c, d) && !c.against[d] && !c.topOpen && !besideSteps(c.cell, d), ()=>CELL_H - MONUMENTS.marbleCourse / 2, MONUMENTS.marbleCourse, MONUMENTS.marbleCourseOut));
        }
        if (role === 'podium') {
            const proud = 0.022, half = 0.065;
            b.with({
                color: stone,
                pattern: PATTERN.marble,
                ink: 'pilasters'
            }, ()=>{
                for (const c of cells){
                    for(let d = 0; d < 4; d = d + 1){
                        if (!wallOn(c, d) || c.against[d] || c.bank[d] || besideSteps(c.cell, d)) continue;
                        const leftSide = d + 3 & 3;
                        const along = neighbor(c.cell, leftSide);
                        const a = along === NO_CELL ? undefined : byCell.get(along);
                        if (!a || !wallOn(a, d) || a.against[d] || a.bank[d] || besideSteps(a.cell, d)) continue;
                        const line = d === 0 || d === 2 ? keyX(c.cell) + (leftSide === 1 ? 1 : 0) : keyZ(c.cell) + (leftSide === 2 ? 1 : 0);
                        if (line % 2 !== 0) continue;
                        const y0 = c.grounded[d] ? baseH : 0;
                        const y1 = c.topOpen ? CELL_H - MONUMENTS.marbleCornice : CELL_H;
                        onSide(c, d, ()=>b.box([
                                0.5 - half,
                                y0,
                                0.5
                            ], [
                                0.5 + half,
                                y1,
                                0.5 + proud
                            ], {
                                skip: [
                                    'n',
                                    'top',
                                    'bottom'
                                ]
                            }));
                    }
                }
            });
        }
        if (castle) {
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.none,
                ink: 'quoins'
            }, ()=>{
                const n = 5, qh = CELL_H / n, proud = 0.024;
                for (const c of cells){
                    for(let d = 0; d < 4; d = d + 1){
                        const next = d + 1 & 3;
                        if (!wallOn(c, d) || !wallOn(c, next)) continue;
                        onSide(c, d, ()=>{
                            for(let i = 0; i < n; i++){
                                const long = (i + keyY(c.cell) * n) % 2 === 0;
                                const la = long ? 0.2 : 0.11, lb = long ? 0.11 : 0.2;
                                b.box([
                                    -0.5 - proud,
                                    i * qh,
                                    0.5 - lb
                                ], [
                                    -0.5 + la,
                                    (i + 1) * qh,
                                    0.5 + proud
                                ], {
                                    only: [
                                        's',
                                        'w',
                                        'e',
                                        'n'
                                    ]
                                });
                            }
                        });
                    }
                }
            });
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.stone,
                ink: 'mass'
            }, ()=>{
                for (const c of cells){
                    for(let d = 0; d < 4; d = d + 1){
                        if (!wallOn(c, d) || rand(s.seed, 'stone', c.cell, d) > 0.55) continue;
                        const w = 0.2 + rand(s.seed, 'stone-w', c.cell, d) * 0.12;
                        const cx = (rand(s.seed, 'stone-x', c.cell, d) - 0.5) * (0.56 - w);
                        const row = 1 + Math.floor(rand(s.seed, 'stone-y', c.cell, d) * 3);
                        onSide(c, d, ()=>b.quad([
                                cx - w / 2,
                                row * 0.17,
                                0.508
                            ], [
                                cx + w / 2,
                                row * 0.17,
                                0.508
                            ], [
                                cx + w / 2,
                                row * 0.17 + 0.16,
                                0.508
                            ], [
                                cx - w / 2,
                                row * 0.17 + 0.16,
                                0.508
                            ]));
                    }
                }
            });
        }
        if (battlements.size) {
            const over = 0.06, wall = 0.12, low = 0.11, merlon = 0.15, half = 0.12;
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.none,
                ink: 'corbels'
            }, ()=>{
                band(embattled, ()=>CELL_H - 0.07, 0.07, over);
                for (const c of cells){
                    for(let d = 0; d < 4; d = d + 1){
                        if (!embattled(c, d)) continue;
                        onSide(c, d, ()=>{
                            for (const bx of [
                                -0.4,
                                -0.2,
                                0,
                                0.2,
                                0.4
                            ])b.box([
                                bx - 0.045,
                                CELL_H - 0.19,
                                0.5
                            ], [
                                bx + 0.045,
                                CELL_H - 0.07,
                                0.5 + over - 0.012
                            ], {
                                skip: [
                                    'n',
                                    'top'
                                ]
                            });
                        });
                    }
                }
            });
            b.with({
                color: stone,
                pattern: PATTERN.none,
                ink: 'battlements'
            }, ()=>{
                band(embattled, ()=>CELL_H, low, over, wall - over);
                const z0 = 0.5 + over - wall, z1 = 0.5 + over, y0 = CELL_H + low, y1 = y0 + merlon;
                for (const c of cells){
                    for(let d = 0; d < 4; d = d + 1){
                        if (!embattled(c, d)) continue;
                        const l = endOf(embattled, c, d, d + 3 & 3), r = endOf(embattled, c, d, d + 1 & 3);
                        onSide(c, d, ()=>{
                            b.box([
                                -half,
                                y0,
                                z0
                            ], [
                                half,
                                y1,
                                z1
                            ], {
                                skip: [
                                    'bottom'
                                ]
                            });
                            b.box([
                                0.5 - half,
                                y0,
                                z0
                            ], [
                                0.5 + (l === 'corner' ? over : 0),
                                y1,
                                z1
                            ], {
                                skip: l === 'stop' || l === 'wall' || l === 'inner' ? [
                                    'bottom'
                                ] : [
                                    'bottom',
                                    'e'
                                ]
                            });
                            b.box([
                                -0.5 - (r === 'corner' ? over : 0),
                                y0,
                                z0
                            ], [
                                -0.5 + half,
                                y1,
                                z1
                            ], {
                                skip: r === 'stop' || r === 'wall' || r === 'inner' ? [
                                    'bottom'
                                ] : [
                                    'bottom',
                                    'w'
                                ]
                            });
                            if (d % 2 === 0) {
                                if (l === 'inner') b.box([
                                    0.5 - over,
                                    CELL_H,
                                    z0
                                ], [
                                    0.5 - over + wall,
                                    y1,
                                    z1
                                ], {
                                    skip: [
                                        'bottom'
                                    ]
                                });
                                if (r === 'inner') b.box([
                                    -0.5 + over - wall,
                                    CELL_H,
                                    z0
                                ], [
                                    -0.5 + over,
                                    y1,
                                    z1
                                ], {
                                    skip: [
                                        'bottom'
                                    ]
                                });
                            }
                        });
                    }
                }
            });
        }
        if (stylobates.size) {
            const has = (c, d)=>{
                if (!stylobates.has(c.cell)) return false;
                const n = neighbor(c.cell, d);
                return n === NO_CELL || !stylobates.has(n);
            };
            const foot = (c)=>-(stylobates.get(c.cell) ?? 0) * CELL_H;
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.none,
                ink: 'stylobate'
            }, ()=>{
                for (const c of cells){
                    if (!stylobates.has(c.cell)) continue;
                    const x = keyX(c.cell), z = keyZ(c.cell), y = keyY(c.cell) * CELL_H + foot(c) + 0.11;
                    b.quad([
                        x,
                        y,
                        z + 1
                    ], [
                        x + 1,
                        y,
                        z + 1
                    ], [
                        x + 1,
                        y,
                        z
                    ], [
                        x,
                        y,
                        z
                    ]);
                }
                band(has, foot, 0.11, 0.0001);
                band(has, foot, 0.055, 0.14);
            });
        }
        const roof = RAMPS.roof[Math.floor(rand(s.seed, 'roof') * RAMPS.roof.length)];
        if (role === 'stoa') stoaRoof(b, s, roof, stone, plan.tags.get(s.id));
        for (const f of features){
            if (f.type === 'battlement' || f.type === 'stylobate') continue;
            if (f.type === 'broad-steps') {
                if (f.cell !== undefined && f.dir !== undefined) ownSockets(plan, anchors, f.id, faceFrame(f.cell, f.dir, CELL_H / 2), {
                    seat: translation(0, 0, -0.38)
                });
                continue;
            }
            const face = f.cell !== undefined && f.dir !== undefined;
            const sub = ()=>new MeshBuilder({
                    ink: f.id
                });
            if (f.type === 'arrow-slit' && face) {
                const mb = sub();
                arrowSlit(mb, 'a', PALETTE.stoneShade);
                b.add(mb, faceFrame(f.cell, f.dir, 0.24));
            } else if (f.type === 'window' && face && f.rule.startsWith('R-M')) {
                const mb = sub();
                const at = faceFrame(f.cell, f.dir, 0.27);
                ownSockets(plan, anchors, f.id, at, slitWindow(mb, 'w', PALETTE.stoneShade, 1.3));
                b.add(mb, at);
            } else if (f.type === 'door' && face && (f.rule.startsWith('R-M') || f.rule.startsWith('J29'))) {
                const mb = sub();
                const at = faceFrame(f.cell, f.dir);
                ownSockets(plan, anchors, f.id, at, towerDoor(mb, PALETTE.stoneShade, PALETTE.wood, 0, parts.has('actor', 'door-leaf')));
                b.add(mb, at);
            } else if (f.type === 'pediment' && face) {
                const p = f.params ?? {};
                b.at(faceFrame(f.cell, f.dir, CELL_H), ()=>pediment(b, stone, roof, p.width ?? 1, p.offset ?? 0, p.depth ?? 1));
            } else if (f.type === 'bollard' && face) {
                const mb = sub();
                const at = faceFrame(f.cell, f.dir, CELL_H);
                ownSockets(plan, anchors, f.id, at, bollard(mb));
                b.add(mb, at);
            } else if (f.type === 'quay-stair' && face) {
                const mb = sub();
                quayStair(mb, keyY(f.cell));
                b.add(mb, faceFrame(f.cell, f.dir));
            } else {
                const at = featureFrame(f);
                if (at) placeFeature(b, anchors, f, at, {
                    plan,
                    structure: s,
                    parts
                });
            }
        }
        return {
            mesh: b.build(),
            anchors
        };
    }
});
