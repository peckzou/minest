import { above, CELL_H, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL, SEA_Y } from '../../core/grid.js';
import { compose, rotationX, rotationY, rotationZ, translation } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { defineGenerator, placeFeature } from '../api.js';
import { featureFrame } from '../frames.js';
import { MeshBuilder, PATTERN } from '../mesh.js';
import { MONUMENTS } from '../../style/monuments.js';
import { PALETTE, RAMPS, rampColor } from '../../style/palette.js';
import { battlementCap, coneCap, domeCap, dovecoteCap, flatCap, pyramidCap, spireCap } from '../../parts/monuments/caps.js';
import { ownSockets, wallFrame } from '../../parts/monuments/kit.js';
import { arrowSlit, BELL_PIVOT, bellShape, clockFace, doveHoles, slitWindow, towerDoor, towerLeafColor } from '../../parts/monuments/openings.js';
import { profileSlab } from '../../parts/monuments/slab.js';
export function towerShape(s, plan) {
    const bottom = s.cells[0];
    const top = s.cells[s.cells.length - 1];
    const tags = plan.tags.get(s.id);
    const features = plan.featuresByStructure.get(s.id) ?? [];
    const inWater = keyY(bottom) === 0 && plan.terrain.height[columnIndex(keyX(bottom), keyZ(bottom))] === 0;
    const belfryAt = features.find((f)=>f.type === 'belfry')?.cell;
    const free = !plan.kinds.has(above(top));
    const lean = free && s.cells.length >= 2 ? MONUMENTS.towerLean : 0;
    const world = compose(translation(keyX(bottom) + 0.5, keyY(bottom) * CELL_H, keyZ(bottom) + 0.5), rotationZ((rand(s.seed, 'lean-x') - 0.5) * 2 * lean), rotationX((rand(s.seed, 'lean-z') - 0.5) * 2 * lean));
    return {
        storeys: s.cells.length,
        round: !(tags?.has('body:square') ?? false),
        foot: inWater ? SEA_Y + MONUMENTS.footingRise : 0,
        belfry: belfryAt === undefined ? -1 : keyY(belfryAt) - keyY(bottom),
        capped: features.some((f)=>f.type === 'cap'),
        world
    };
}
function bell(b, span, y, swinging) {
    b.with({
        color: PALETTE.wood,
        pattern: PATTERN.none,
        ink: 'bell-beam'
    }, ()=>b.boxAt([
            0,
            y + 0.3,
            0
        ], [
            span,
            0.05,
            0.06
        ]));
    if (!swinging) b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.none,
        ink: 'bell'
    }, ()=>b.at(translation(0, y + 0.3, 0), ()=>bellShape(b)));
}
export default defineGenerator({
    kind: 'tower',
    build (s, plan, parts) {
        const b = new MeshBuilder({
            ink: s.id
        });
        const anchors = {};
        const shape = towerShape(s, plan);
        const { storeys: n, round, foot, belfry, world } = shape;
        const bottomY = keyY(s.cells[0]);
        let tint = s.color;
        if (plan.roles.get(s.id)?.role === 'castle-turret') {
            tint = 0;
            find: for (const cell of s.cells){
                for(let d = 0; d < 4; d = d + 1){
                    const n = neighbor(cell, d);
                    const kind = n === NO_CELL ? undefined : plan.kinds.get(n);
                    if (kind === 'marble' || kind === 'wall') {
                        tint = plan.world.blocks.get(n)?.color ?? 0;
                        break find;
                    }
                }
            }
        }
        const stone = rampColor('tower', tint);
        const roof = RAMPS.roof[Math.floor(rand(s.seed, 'roof') * RAMPS.roof.length)];
        const look = {
            stone,
            roof,
            vary: rand(s.seed, 'cap')
        };
        const top = n * CELL_H;
        const R = MONUMENTS.towerRadius, half = MONUMENTS.towerHalf;
        const rAt = (y)=>round ? R - MONUMENTS.towerBatter * y / CELL_H : half;
        const features = plan.featuresByStructure.get(s.id) ?? [];
        b.at(world, ()=>{
            if (foot > 0) {
                b.with({
                    color: PALETTE.stoneShade,
                    pattern: PATTERN.stone,
                    ink: 'footing'
                }, ()=>{
                    if (round) b.lathe([
                        [
                            R + 0.13,
                            0
                        ],
                        [
                            R + 0.13,
                            foot - 0.05
                        ],
                        [
                            R + 0.08,
                            foot
                        ],
                        [
                            0,
                            foot
                        ]
                    ], {
                        segments: 18
                    });
                    else b.boxAt([
                        0,
                        0,
                        0
                    ], [
                        half * 2 + 0.22,
                        foot,
                        half * 2 + 0.22
                    ], {
                        skip: [
                            'bottom'
                        ]
                    });
                });
            }
            const plinthTop = foot + 0.11;
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.none,
                ink: 'plinth'
            }, ()=>{
                if (round) b.lathe([
                    [
                        R + 0.065,
                        foot
                    ],
                    [
                        R + 0.065,
                        foot + 0.07
                    ],
                    [
                        R + 0.02,
                        plinthTop
                    ]
                ], {
                    segments: 18
                });
                else {
                    b.boxAt([
                        0,
                        foot,
                        0
                    ], [
                        half * 2 + 0.12,
                        0.08,
                        half * 2 + 0.12
                    ], {
                        skip: [
                            'bottom'
                        ]
                    });
                    b.boxAt([
                        0,
                        foot + 0.08,
                        0
                    ], [
                        half * 2 + 0.05,
                        0.03,
                        half * 2 + 0.05
                    ], {
                        skip: [
                            'bottom'
                        ]
                    });
                }
            });
            const sill = 0.14;
            const bodyTop = belfry >= 0 ? belfry * CELL_H + sill : top;
            b.with({
                color: stone,
                pattern: PATTERN.stone,
                ink: 'body'
            }, ()=>{
                if (round) {
                    b.lathe([
                        [
                            rAt(plinthTop),
                            plinthTop
                        ],
                        [
                            rAt(bodyTop),
                            bodyTop
                        ]
                    ], {
                        segments: 18
                    });
                } else {
                    b.box([
                        -half,
                        plinthTop,
                        -half
                    ], [
                        half,
                        bodyTop,
                        half
                    ], {
                        skip: belfry >= 0 ? [
                            'bottom'
                        ] : [
                            'bottom',
                            'top'
                        ]
                    });
                    if (belfry >= 0) {
                        const inner = half - 0.085;
                        for(let d = 0; d < 4; d++){
                            b.at(rotationY(d * Math.PI / 2), ()=>profileSlab(b, {
                                    u0: -half,
                                    u1: half,
                                    v0: bodyTop,
                                    v1: top,
                                    z0: inner,
                                    z1: half,
                                    openings: [
                                        {
                                            lo: -0.2,
                                            hi: 0.2,
                                            spring: 0.17,
                                            rise: 0.2
                                        }
                                    ],
                                    segments: 10
                                }));
                        }
                    }
                }
            });
            if (belfry >= 0 && !round) bell(b, half * 2 - 0.1, bodyTop, parts.has('actor', 'bell'));
            const every = Math.max(1, Math.round(MONUMENTS.bandEvery));
            for(let k = every; k < n; k += every){
                const y = k * CELL_H;
                if (belfry >= 0 && k >= belfry) break;
                b.with({
                    color: PALETTE.stoneShade,
                    pattern: PATTERN.none,
                    ink: `band${k}`
                }, ()=>{
                    const r = rAt(y);
                    if (round) b.lathe([
                        [
                            r - 0.005,
                            y - 0.05
                        ],
                        [
                            r + 0.035,
                            y - 0.035
                        ],
                        [
                            r + 0.035,
                            y + 0.035
                        ],
                        [
                            r - 0.005,
                            y + 0.05
                        ]
                    ], {
                        segments: 18
                    });
                    else b.boxAt([
                        0,
                        y - 0.04,
                        0
                    ], [
                        half * 2 + 0.07,
                        0.08,
                        half * 2 + 0.07
                    ]);
                });
            }
            if (belfry >= 0 && !round) {
                b.with({
                    color: PALETTE.stoneShade,
                    pattern: PATTERN.none,
                    ink: 'belfry-sill'
                }, ()=>{
                    const o = half + 0.04, i = half, y = bodyTop;
                    b.boxAt([
                        0,
                        bodyTop - 0.05,
                        0
                    ], [
                        o * 2,
                        0.05,
                        o * 2
                    ], {
                        skip: [
                            'bottom',
                            'top'
                        ]
                    });
                    b.quad([
                        -o,
                        y,
                        -o
                    ], [
                        -o,
                        y,
                        -i
                    ], [
                        o,
                        y,
                        -i
                    ], [
                        o,
                        y,
                        -o
                    ]);
                    b.quad([
                        -o,
                        y,
                        i
                    ], [
                        -o,
                        y,
                        o
                    ], [
                        o,
                        y,
                        o
                    ], [
                        o,
                        y,
                        i
                    ]);
                    b.quad([
                        -o,
                        y,
                        -i
                    ], [
                        -o,
                        y,
                        i
                    ], [
                        -i,
                        y,
                        i
                    ], [
                        -i,
                        y,
                        -i
                    ]);
                    b.quad([
                        i,
                        y,
                        -i
                    ], [
                        i,
                        y,
                        i
                    ], [
                        o,
                        y,
                        i
                    ], [
                        o,
                        y,
                        -i
                    ]);
                });
            }
            if (!shape.capped) b.at(translation(0, top, 0), ()=>flatCap(b, rAt(top), round));
        });
        const wall = (f, y, sink = 0.012)=>wallFrame(f.dir, rAt(y) - (round ? sink : 0), y);
        const storeyOf = (f)=>keyY(f.cell) - bottomY;
        for (const f of features){
            const id = f.id;
            const draw = (local, fn)=>{
                const mb = new MeshBuilder({
                    ink: id
                });
                const sockets = fn(mb);
                const at = compose(world, local);
                b.add(mb, at);
                if (sockets) ownSockets(plan, anchors, id, at, sockets);
            };
            switch(f.type){
                case 'cap':
                    {
                        const r = rAt(top);
                        draw(translation(0, top, 0), (mb)=>{
                            switch(f.variant){
                                case 'spire':
                                    return spireCap(mb, r, look);
                                case 'pyramid':
                                    return pyramidCap(mb, r, look);
                                case 'battlements':
                                    return battlementCap(mb, r, look);
                                case 'dome':
                                    return domeCap(mb, r, {
                                        ...look,
                                        roof: PALETTE.shallow
                                    });
                                case 'dovecote':
                                    return dovecoteCap(mb, r, look);
                                case 'flat':
                                    return flatCap(mb, r, round);
                                default:
                                    return round ? coneCap(mb, r, look) : pyramidCap(mb, r, look);
                            }
                        });
                        break;
                    }
                case 'belfry':
                    ownSockets(plan, anchors, id, world, {
                        bell: translation(0, storeyOf(f) * CELL_H + BELL_PIVOT, 0)
                    });
                    break;
                case 'window':
                    {
                        const y = Math.max(storeyOf(f) * CELL_H, foot) + 0.3 + (f.params?.lift ?? 0) + (rand(s.seed, id) - 0.5) * 0.03;
                        draw(wall(f, y), (mb)=>slitWindow(mb, 'w', PALETTE.stoneShade));
                        break;
                    }
                case 'arrow-slit':
                    draw(wall(f, storeyOf(f) * CELL_H + 0.26, 0.004), (mb)=>arrowSlit(mb, 'a', PALETTE.stoneShade));
                    break;
                case 'door':
                    {
                        const y = Math.max(storeyOf(f) * CELL_H, foot);
                        const leaf = towerLeafColor('tower', s.seed);
                        draw(wall(f, y, 0.02), (mb)=>towerDoor(mb, PALETTE.stoneShade, leaf, f.params?.steps ?? 0, parts.has('actor', 'door-leaf')));
                        break;
                    }
                case 'clock-face':
                    draw(wall(f, storeyOf(f) * CELL_H + 0.42, 0), (mb)=>clockFace(mb, 'c', 0.25, 1 + Math.floor(rand(s.seed, 'hour') * 11) + rand(s.seed, 'minute'), !parts.has('actor', 'clock-hands')));
                    break;
                case 'dove-holes':
                    draw(wall(f, storeyOf(f) * CELL_H + 0.1, 0.01), (mb)=>doveHoles(mb, 'd', PALETTE.stoneShade));
                    break;
                default:
                    {
                        const at = featureFrame(f);
                        if (at) placeFeature(b, anchors, f, at, {
                            plan,
                            structure: s,
                            parts
                        });
                    }
            }
        }
        return {
            mesh: b.build(),
            anchors
        };
    }
});
