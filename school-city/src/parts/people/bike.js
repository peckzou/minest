import { compose, rotationX, rotationY, rotationZ, translation } from '../../core/mat4.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { tube } from '../ground/kit.js';
import { PALETTE } from '../../style/palette.js';
export const BIKE_AT = {
    wheel: 0.092,
    axle: 0.094,
    rear: -0.138,
    front: 0.138,
    crankZ: 0.015,
    crankY: 0.09,
    crank: 0.035,
    saddleZ: -0.058,
    saddleY: 0.198,
    barZ: 0.088,
    barY: 0.218,
    grip: 0.052
};
const SEAT = [
    -0.045,
    0.172
];
const HEAD = [
    0.1,
    0.186
];
const TUBE = 0.011;
export const BIKE_PAINT = [
    PALETTE.red,
    PALETTE.glass
];
const WICKER = '#b07a3e';
const { axle: cy, rear, front } = BIKE_AT;
function drawFrame(b, paint) {
    const sy = BIKE_AT.saddleY, by = BIKE_AT.barY, bz = BIKE_AT.barZ;
    b.with({
        color: paint,
        pattern: PATTERN.none,
        ink: 'bike'
    }, ()=>{
        tube(b, [
            [
                0,
                cy,
                rear
            ],
            [
                0,
                SEAT[1],
                SEAT[0]
            ],
            [
                0,
                HEAD[1],
                HEAD[0]
            ],
            [
                0,
                cy,
                front
            ]
        ], TUBE, {
            seg: 3
        });
        tube(b, [
            [
                0,
                SEAT[1],
                SEAT[0]
            ],
            [
                0,
                BIKE_AT.crankY,
                BIKE_AT.crankZ
            ],
            [
                0,
                cy,
                rear
            ]
        ], TUBE, {
            seg: 3
        });
        tube(b, [
            [
                0,
                SEAT[1],
                SEAT[0]
            ],
            [
                0,
                sy - 0.014,
                BIKE_AT.saddleZ + 0.004
            ]
        ], TUBE * 0.85, {
            seg: 3
        });
        tube(b, [
            [
                0,
                HEAD[1],
                HEAD[0]
            ],
            [
                0,
                by,
                bz
            ]
        ], TUBE * 0.85, {
            seg: 3
        });
    });
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: 'bike'
    }, ()=>{
        tube(b, [
            [
                -BIKE_AT.grip,
                by + 0.004,
                bz - 0.026
            ],
            [
                -0.022,
                by,
                bz
            ],
            [
                0.022,
                by,
                bz
            ],
            [
                BIKE_AT.grip,
                by + 0.004,
                bz - 0.026
            ]
        ], 0.008, {
            seg: 3
        });
    });
    b.with({
        color: PALETTE.trunk,
        pattern: PATTERN.none,
        ink: 'bike'
    }, ()=>b.box([
            -0.017,
            sy - 0.016,
            BIKE_AT.saddleZ - 0.038
        ], [
            0.017,
            sy,
            BIKE_AT.saddleZ + 0.032
        ]));
    b.with({
        color: WICKER,
        pattern: PATTERN.thatch,
        ink: 'bike-basket'
    }, ()=>b.box([
            -0.04,
            by - 0.026,
            bz + 0.016
        ], [
            0.04,
            by + 0.034,
            bz + 0.086
        ], {
            skip: [
                'top'
            ]
        }));
    b.with({
        color: mix(WICKER, PALETTE.ink, 0.35),
        pattern: PATTERN.none,
        ink: 'bike-basket'
    }, ()=>b.box([
            -0.036,
            by - 0.022,
            bz + 0.02
        ], [
            0.036,
            by - 0.016,
            bz + 0.082
        ]));
}
function mix(a, c, k) {
    const p = (s, i)=>parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
    const h = (v)=>Math.round(v).toString(16).padStart(2, '0');
    return `#${h(p(a, 0) * (1 - k) + p(c, 0) * k)}${h(p(a, 1) * (1 - k) + p(c, 1) * k)}${h(p(a, 2) * (1 - k) + p(c, 2) * k)}`;
}
function drawWheel(b, segments) {
    const r = BIKE_AT.wheel;
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: 'bike'
    }, ()=>{
        b.at(rotationZ(Math.PI / 2), ()=>b.lathe([
                [
                    r - 0.016,
                    -0.007
                ],
                [
                    r,
                    -0.007
                ],
                [
                    r,
                    0.007
                ],
                [
                    r - 0.016,
                    0.007
                ],
                [
                    r - 0.016,
                    -0.007
                ]
            ], {
                segments
            }));
        b.box([
            -0.003,
            -r + 0.01,
            -0.003
        ], [
            0.003,
            r - 0.01,
            0.003
        ]);
        b.box([
            -0.003,
            -0.003,
            -r + 0.01
        ], [
            0.003,
            0.003,
            r - 0.01
        ]);
    });
}
function drawCrank(b) {
    const c = BIKE_AT.crank;
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: 'bike'
    }, ()=>{
        b.box([
            0.012,
            -0.004,
            -0.004
        ], [
            0.018,
            0.004,
            c
        ]);
        b.box([
            -0.018,
            -0.004,
            -c
        ], [
            -0.012,
            0.004,
            0.004
        ]);
        b.box([
            0.018,
            -0.004,
            c - 0.012
        ], [
            0.04,
            0.004,
            c + 0.012
        ]);
        b.box([
            -0.04,
            -0.004,
            -c - 0.012
        ], [
            -0.018,
            0.004,
            -c + 0.012
        ]);
    });
}
export function drawBike(b, paint, segments = 10) {
    drawFrame(b, paint);
    for (const z of [
        rear,
        front
    ])b.at(translation(0, cy, z), ()=>drawWheel(b, segments));
    b.at(translation(0, BIKE_AT.crankY, BIKE_AT.crankZ), ()=>drawCrank(b));
}
const cache = new Map();
export function riddenBike(paint) {
    const k = `ridden:${paint}`;
    let m = cache.get(k);
    if (!m) {
        const colour = BIKE_PAINT[paint % BIKE_PAINT.length];
        const frame = new MeshBuilder({
            ink: `bike-${paint}`
        });
        drawFrame(frame, colour);
        const wheel = new MeshBuilder({
            ink: 'bike-wheel'
        });
        drawWheel(wheel, 10);
        const crank = new MeshBuilder({
            ink: 'bike-crank'
        });
        drawCrank(crank);
        m = {
            frame: frame.build(),
            wheel: wheel.build(),
            crank: crank.build()
        };
        cache.set(k, m);
    }
    return m;
}
export function wholeBike(paint, cheap = false) {
    const k = `whole:${paint}:${cheap ? 1 : 0}`;
    let m = cache.get(k);
    if (!m) {
        const b = new MeshBuilder({
            ink: `bike-${paint}`
        });
        drawBike(b, BIKE_PAINT[paint % BIKE_PAINT.length], cheap ? 7 : 10);
        m = b.build();
        cache.set(k, m);
    }
    return m;
}
export const LEAN = 0.1;
export function leaningAt(x, z) {
    return compose(translation(x, 0, z), rotationX(-LEAN), rotationY(Math.PI / 2));
}
