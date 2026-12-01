import { compose, rotationX, translation } from '../../../core/mat4.js';
import { PATTERN } from '../../../gen/mesh.js';
import { PALETTE, RAMPS } from '../../../style/palette.js';
import { ball } from '../kit.js';
import { drawHull, face, flat, stick, thwart, unit } from '../boats/hull.js';
import { onMast } from './rig.js';
export function drawMast(b, m, spar, topColor, ink) {
    const tilt = rotationX(-m.rake);
    b.with({
        color: spar,
        ink
    }, ()=>{
        b.at(compose(translation(0, m.foot, m.z), tilt), ()=>{
            const h = m.head - m.foot;
            const top = m.top !== null ? m.top - m.foot : h * 0.6;
            b.lathe([
                [
                    m.r0,
                    -0.02
                ],
                [
                    m.r0 * 0.82,
                    top
                ]
            ], {
                segments: 8
            });
            b.lathe([
                [
                    m.r0 * 0.62,
                    top
                ],
                [
                    m.r1 * 0.7,
                    h
                ],
                [
                    0,
                    h + 0.02
                ]
            ], {
                segments: 7
            });
        });
    });
    if (m.top !== null) {
        b.with({
            color: topColor,
            ink: `${ink}-top`
        }, ()=>{
            const [, , z] = onMast(m, m.top);
            b.at(translation(0, 0, z), ()=>{
                b.lathe([
                    [
                        m.r0 * 0.9,
                        m.top - 0.1
                    ],
                    [
                        0.17,
                        m.top - 0.02
                    ],
                    [
                        0.2,
                        m.top
                    ],
                    [
                        0.2,
                        m.top + 0.07
                    ],
                    [
                        0.15,
                        m.top + 0.07
                    ]
                ], {
                    segments: 10
                });
            });
        });
    }
}
export function line(b, a, c, w = 0.018) {
    stick(b, a, c, w);
}
export function shrouds(b, from, railAt, n, spread, w = 0.018) {
    for(let i = 0; i < n; i++){
        const dz = n === 1 ? 0 : -spread + 2 * spread * i / (n - 1);
        for (const side of [
            1,
            -1
        ]){
            const r = railAt(dz);
            line(b, [
                from[0] + side * 0.03,
                from[1],
                from[2]
            ], [
                side * r[0],
                r[1],
                r[2]
            ], w);
        }
    }
}
export function lantern(b, x, y, z, r, ink) {
    b.with({
        color: PALETTE.metal,
        ink: `${ink}-iron`
    }, ()=>{
        b.at(translation(x, 0, z), ()=>{
            b.lathe([
                [
                    0.016,
                    y - 0.14
                ],
                [
                    0.016,
                    y - r * 0.8
                ]
            ], {
                segments: 5
            });
            b.lathe([
                [
                    r * 1.05,
                    y + r * 0.6
                ],
                [
                    r * 0.2,
                    y + r * 1.55
                ],
                [
                    0,
                    y + r * 1.6
                ]
            ], {
                segments: 6
            });
        });
    });
    b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.glow,
        ink: `${ink}-glow`
    }, ()=>ball(b, x, y, z, r * 0.9, r, r * 0.9, 7, 4));
}
export function figurehead(b, kind, at, ink) {
    const [x, y, z] = at;
    const color = [
        PALETTE.yellow,
        PALETTE.white,
        PALETTE.red,
        RAMPS.roof[1]
    ][kind % 4];
    b.with({
        color,
        ink
    }, ()=>{
        b.at(compose(translation(x, y, z), rotationX(-0.75)), ()=>{
            ball(b, 0, 0, 0.0, 0.07, 0.07, 0.15, 8, 5);
            if (kind === 0) {
                ball(b, 0, 0.03, 0.17, 0.085, 0.08, 0.08, 8, 5);
                ball(b, 0, 0.02, 0.24, 0.045, 0.045, 0.05, 6, 4);
            } else if (kind === 1) {
                ball(b, 0, 0.02, 0.17, 0.05, 0.055, 0.05, 7, 4);
                ball(b, 0, 0.0, 0.12, 0.06, 0.03, 0.05, 6, 3);
            } else if (kind === 2) {
                ball(b, 0, 0.03, 0.18, 0.045, 0.045, 0.09, 7, 4);
                ball(b, 0, 0.09, 0.14, 0.012, 0.05, 0.025, 4, 3);
            } else {
                ball(b, 0, 0.03, 0.17, 0.05, 0.05, 0.05, 7, 4);
                ball(b, 0, 0.02, 0.24, 0.015, 0.015, 0.05, 4, 3);
                ball(b, 0.09, 0.02, 0.0, 0.11, 0.02, 0.07, 6, 3);
                ball(b, -0.09, 0.02, 0.0, 0.11, 0.02, 0.07, 6, 3);
            }
        });
    });
}
export function prism(b, outline, halfWidth) {
    const n = outline.length;
    const side = (s)=>outline.map(([z, y])=>[
                s * halfWidth(z, y),
                y,
                z
            ]);
    const r = side(1), l = side(-1);
    flat(b, r, [
        1,
        0,
        0
    ]);
    flat(b, l, [
        -1,
        0,
        0
    ]);
    for(let i = 0; i < n; i++){
        const j = (i + 1) % n;
        const ez = outline[j][0] - outline[i][0], ey = outline[j][1] - outline[i][1];
        const nn = unit([
            0,
            -ez,
            ey
        ]);
        face(b, [
            r[i],
            r[j],
            l[j],
            l[i]
        ], [
            nn,
            nn,
            nn,
            nn
        ]);
    }
}
function boatSpec() {
    return {
        length: 1.0,
        beam: 0.4,
        freeboard: 0.12,
        bowRise: 0.07,
        sternRise: 0.03,
        draft: 0.06,
        widest: 0.42,
        transom: 0.62,
        bowPoint: 1,
        stemRake: 0.4,
        transomRake: 0.14,
        round: 0.36,
        vee: 0.85,
        skin: 0.025,
        strake: 0.036,
        boot: 0.02,
        sole: 0.02,
        stations: 8
    };
}
export function shipsBoat(b, x, deckY, z, colors) {
    const spec = boatSpec();
    const lift = spec.draft + 0.05;
    b.with({
        color: colors.seat,
        ink: 'chocks'
    }, ()=>{
        for (const dz of [
            -0.26,
            0.24
        ])b.boxAt([
            x,
            deckY,
            z + dz
        ], [
            0.34,
            0.07,
            0.06
        ], {
            skip: [
                'bottom'
            ]
        });
    });
    b.at(translation(x, deckY + lift, z), ()=>{
        const hull = drawHull(b, spec, {
            bottom: colors.strake,
            topsides: colors.topsides,
            strake: colors.strake,
            rail: colors.seat,
            inside: PALETTE.wood,
            sole: colors.seat
        }, {
            hull: 'boat',
            inside: 'boat-inside'
        });
        b.with({
            color: colors.seat,
            ink: 'boat-thwarts'
        }, ()=>{
            for (const t of [
                0.35,
                0.62
            ])thwart(b, hull, t, 0.08, hull.sheer(t) - 0.03);
        });
    });
}
