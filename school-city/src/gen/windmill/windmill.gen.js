import { CELL_H, DIR4, keyX, keyY, keyZ } from '../../core/grid.js';
import { compose, rotationX, rotationY, translation } from '../../core/mat4.js';
import { PALETTE } from '../../style/palette.js';
import { WINDMILL } from '../../style/houses.js';
import { defineGenerator, placeFeatures } from '../api.js';
import { MeshBuilder, PATTERN } from '../mesh.js';
import { capRoof, hubInNeck, millCap } from './cap.js';
const yawOf = (dir)=>Math.atan2(DIR4[dir][0], DIR4[dir][1]);
export default defineGenerator({
    kind: 'windmill',
    build (s, plan, parts) {
        const b = new MeshBuilder({
            ink: s.id
        });
        const anchors = {};
        const cells = [
            ...s.cells
        ].sort((a, c)=>keyY(a) - keyY(c));
        const bottom = cells[0];
        const n = cells.length;
        const H = n * CELL_H;
        const cx = keyX(bottom) + 0.5, cz = keyZ(bottom) + 0.5, y0 = keyY(bottom) * CELL_H;
        const raised = plan.tags.get(s.id)?.has('raised') ?? false;
        const foot = raised ? 0.36 : WINDMILL.footR + Math.min(0.06, (n - 1) * 0.03);
        const neck = WINDMILL.neckR;
        const radiusAt = (y)=>foot + (neck - foot) * (y / H);
        const lean = Math.atan2(foot - neck, H);
        const features = plan.featuresByStructure.get(s.id) ?? [];
        const cap = features.find((f)=>f.type === 'cap');
        const facing = cap?.dir ?? 2;
        const door = features.find((f)=>f.type === 'door');
        b.at(translation(cx, y0, cz), ()=>{
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.stone,
                ink: 'foot'
            }, ()=>b.lathe([
                    [
                        foot + 0.045,
                        0
                    ],
                    [
                        foot + 0.045,
                        0.09
                    ],
                    [
                        foot + 0.01,
                        0.12
                    ]
                ], {
                    segments: 16
                }));
            b.with({
                color: PALETTE.white,
                pattern: PATTERN.plaster,
                ink: 'body'
            }, ()=>b.lathe([
                    [
                        foot,
                        0
                    ],
                    [
                        radiusAt(H * 0.5) + 0.012,
                        H * 0.5
                    ],
                    [
                        neck,
                        H
                    ]
                ], {
                    segments: 16
                }));
            for(let k = 1; k < n; k++){
                const y = k * CELL_H, r = radiusAt(y) + 0.012;
                b.with({
                    color: PALETTE.stoneShade,
                    ink: `band${k}`
                }, ()=>b.lathe([
                        [
                            r + 0.02,
                            y - 0.03
                        ],
                        [
                            r + 0.02,
                            y + 0.03
                        ]
                    ], {
                        segments: 16,
                        capTop: true
                    }));
            }
            for(let k = 0; k < n; k++){
                const y = k * CELL_H + 0.42;
                for (const side of [
                    1,
                    3
                ]){
                    const d = (((door?.dir ?? facing) + side + k) % 4 + 4) % 4;
                    if (k === 0 && d === door?.dir || k === n - 1 && d === facing) continue;
                    b.at(compose(rotationY(yawOf(d)), translation(0, y, radiusAt(y) - 0.012), rotationX(-lean)), ()=>{
                        b.with({
                            color: PALETTE.stoneShade,
                            ink: `window${k}-${side}`
                        }, ()=>{
                            b.box([
                                -0.085,
                                -0.11,
                                0
                            ], [
                                0.085,
                                0.13,
                                0.045
                            ], {
                                skip: [
                                    'n'
                                ]
                            });
                            b.box([
                                -0.11,
                                -0.145,
                                0
                            ], [
                                0.11,
                                -0.11,
                                0.07
                            ], {
                                skip: [
                                    'n'
                                ]
                            });
                            b.with({
                                color: PALETTE.glass,
                                pattern: PATTERN.glass
                            }, ()=>b.quad([
                                    -0.05,
                                    -0.08,
                                    0.049
                                ], [
                                    0.05,
                                    -0.08,
                                    0.049
                                ], [
                                    0.05,
                                    0.1,
                                    0.049
                                ], [
                                    -0.05,
                                    0.1,
                                    0.049
                                ]));
                        });
                    });
                }
            }
            if (features.some((f)=>f.type === 'gallery')) {
                const y = H - 0.5, r = radiusAt(y);
                b.with({
                    color: PALETTE.wood,
                    pattern: PATTERN.planks,
                    ink: 'gallery'
                }, ()=>{
                    b.lathe([
                        [
                            r,
                            y - 0.06
                        ],
                        [
                            r + 0.2,
                            y - 0.02
                        ],
                        [
                            r + 0.2,
                            y + 0.02
                        ]
                    ], {
                        segments: 12,
                        capTop: true
                    });
                });
                b.with({
                    color: PALETTE.wood,
                    ink: 'gallery-rail'
                }, ()=>{
                    b.lathe([
                        [
                            r + 0.185,
                            y + 0.2
                        ],
                        [
                            r + 0.2,
                            y + 0.225
                        ]
                    ], {
                        segments: 12,
                        capTop: false
                    });
                    for(let i = 0; i < 12; i++){
                        const a = i / 12 * Math.PI * 2;
                        b.boxAt([
                            Math.cos(a) * (r + 0.19),
                            y + 0.02,
                            Math.sin(a) * (r + 0.19)
                        ], [
                            0.025,
                            0.19,
                            0.025
                        ], {
                            skip: [
                                'bottom',
                                'top'
                            ]
                        });
                    }
                });
            }
            b.at(compose(translation(0, H, 0), rotationY(yawOf(facing))), ()=>{
                b.with({
                    color: PALETTE.white,
                    ink: 'curb'
                }, ()=>b.lathe([
                        [
                            neck + 0.035,
                            -0.03
                        ],
                        [
                            neck + 0.035,
                            0.035
                        ]
                    ], {
                        segments: 16,
                        capTop: true
                    }));
                if (!parts.has('actor', 'mill-cap')) millCap(b, neck, capRoof(s.seed));
            });
        });
        const hub = compose(translation(cx, y0 + H, cz), rotationY(yawOf(facing)), hubInNeck(neck));
        if (cap) for (const socket of plan.socketsByOwner.get(cap.id) ?? [])anchors[socket.id] = hub;
        placeFeatures(b, anchors, s, plan, parts, (f)=>{
            if (f.type === 'cap' || f.type === 'gallery') return null;
            if (f.type === 'door' && f.dir !== undefined) {
                return compose(translation(cx, y0, cz), rotationY(yawOf(f.dir)), translation(0, 0, foot - 0.03), rotationX(-lean));
            }
            return undefined;
        });
        return {
            mesh: b.build(),
            anchors
        };
    }
});
