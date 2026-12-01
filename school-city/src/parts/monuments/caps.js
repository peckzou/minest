import { rotationY, translation } from '../../core/mat4.js';
import { PATTERN } from '../../gen/mesh.js';
import { MONUMENTS } from '../../style/monuments.js';
import { PALETTE } from '../../style/palette.js';
import { around, ball, TAU } from './kit.js';
const tip = (y)=>({
        'tower-top': translation(0, y, 0),
        'flag-mount': translation(0, y, 0)
    });
function finial(b, y, color = PALETTE.yellow) {
    b.with({
        color,
        pattern: PATTERN.none,
        ink: 'finial'
    }, ()=>{
        b.lathe([
            [
                0.022,
                y - 0.03
            ],
            [
                0.016,
                y + 0.05
            ]
        ], {
            segments: 6
        });
        ball(b, 0, y + 0.075, 0, 0.04, 0.04, 8);
    });
    return y + 0.115;
}
function roundCorbel(b, r, out, drop = 0.13) {
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.none,
        ink: 'corbel'
    }, ()=>b.lathe([
            [
                r,
                -drop
            ],
            [
                r + out * 0.55,
                -drop * 0.55
            ],
            [
                r + out,
                -drop * 0.3
            ],
            [
                r + out,
                0
            ]
        ], {
            segments: 18
        }));
}
export function coneCap(b, r, look, rise = MONUMENTS.coneRise) {
    const out = 0.06;
    roundCorbel(b, r, out, 0.16);
    const eave = r + MONUMENTS.towerEave + look.vary * 0.02;
    const h = rise * (0.94 + look.vary * 0.14);
    b.with({
        color: look.roof,
        pattern: PATTERN.shingles,
        ink: 'roof'
    }, ()=>b.lathe([
            [
                r + out - 0.01,
                0
            ],
            [
                eave,
                -0.015
            ],
            [
                eave,
                0.03
            ],
            [
                eave * 0.74,
                h * 0.2
            ],
            [
                eave * 0.46,
                h * 0.5
            ],
            [
                eave * 0.2,
                h * 0.8
            ],
            [
                0,
                h
            ]
        ], {
            segments: 18
        }));
    return tip(finial(b, h - 0.01));
}
export function dovecoteCap(b, r, look) {
    const out = 0.04;
    roundCorbel(b, r, out, 0.1);
    const eave = r + MONUMENTS.towerEave;
    const h = 0.42;
    b.with({
        color: look.roof,
        pattern: PATTERN.shingles,
        ink: 'roof'
    }, ()=>b.lathe([
            [
                r + out - 0.01,
                0
            ],
            [
                eave,
                -0.015
            ],
            [
                eave,
                0.03
            ],
            [
                eave * 0.6,
                h * 0.45
            ],
            [
                0.13,
                h
            ]
        ], {
            segments: 18
        }));
    b.with({
        color: PALETTE.white,
        pattern: PATTERN.none,
        ink: 'lantern'
    }, ()=>{
        around(b, 6, 0.1, 0, ()=>b.boxAt([
                0,
                h - 0.01,
                0
            ], [
                0.035,
                0.15,
                0.035
            ]));
        b.lathe([
            [
                0.13,
                h - 0.01
            ],
            [
                0.13,
                h + 0.01
            ]
        ], {
            segments: 10
        });
    });
    b.with({
        color: look.roof,
        pattern: PATTERN.shingles,
        ink: 'lantern-roof'
    }, ()=>b.lathe([
            [
                0.17,
                h + 0.13
            ],
            [
                0.17,
                h + 0.15
            ],
            [
                0,
                h + 0.33
            ]
        ], {
            segments: 10,
            capBottom: true
        }));
    const sockets = tip(finial(b, h + 0.32));
    sockets.perch = translation(0, h + 0.02, 0.15);
    return sockets;
}
export function battlementCap(b, r, look) {
    const out = 0.075, wall = 0.085, parapet = 0.11, merlon = 0.13;
    const R = r + out;
    b.with({
        color: look.stone,
        pattern: PATTERN.stone,
        ink: 'crown'
    }, ()=>{
        b.lathe([
            [
                r,
                -0.2
            ],
            [
                r + out * 0.5,
                -0.13
            ],
            [
                R,
                -0.07
            ],
            [
                R,
                parapet
            ],
            [
                R - wall,
                parapet
            ],
            [
                R - wall,
                0.0
            ],
            [
                0,
                0.0
            ]
        ], {
            segments: 16
        });
        const n = 8, sweep = TAU / n * 0.55;
        for(let i = 0; i < n; i++){
            const start = i / n * TAU + look.vary;
            const ringAt = (rad, y, t)=>[
                    rad * Math.cos(t),
                    y,
                    rad * Math.sin(t)
                ];
            b.lathe([
                [
                    R,
                    parapet
                ],
                [
                    R,
                    parapet + merlon
                ],
                [
                    R - wall,
                    parapet + merlon
                ],
                [
                    R - wall,
                    parapet
                ]
            ], {
                segments: 2,
                start,
                sweep
            });
            for (const [t, flip] of [
                [
                    start,
                    false
                ],
                [
                    start + sweep,
                    true
                ]
            ]){
                const a = ringAt(R, parapet, t), c = ringAt(R, parapet + merlon, t), d = ringAt(R - wall, parapet + merlon, t), e = ringAt(R - wall, parapet, t);
                if (flip) b.quad(a, c, d, e);
                else b.quad(e, d, c, a);
            }
        }
    });
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: 'staff'
    }, ()=>b.lathe([
            [
                0.02,
                0
            ],
            [
                0.014,
                0.42
            ]
        ], {
            segments: 6,
            capTop: true
        }));
    return {
        'tower-top': translation(0, 0.42, 0),
        'flag-mount': translation(0, 0.42, 0),
        perch: translation(0, parapet + merlon, R - wall / 2)
    };
}
export function domeCap(b, r, look) {
    const R = r + 0.035;
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.none,
        ink: 'drum'
    }, ()=>b.lathe([
            [
                r,
                -0.08
            ],
            [
                R + 0.03,
                -0.04
            ],
            [
                R + 0.03,
                0.05
            ],
            [
                R,
                0.05
            ]
        ], {
            segments: 18
        }));
    const dome = [];
    for(let i = 0; i <= 6; i++){
        const a = i / 6 * (Math.PI / 2);
        dome.push([
            i === 6 ? 0 : R * Math.cos(a),
            0.05 + R * 0.95 * Math.sin(a)
        ]);
    }
    b.with({
        color: look.roof,
        pattern: PATTERN.metal,
        ink: 'dome'
    }, ()=>b.lathe(dome, {
            segments: 18
        }));
    const turn = look.vary * TAU;
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: 'slit'
    }, ()=>b.at(rotationY(turn), ()=>{
            for(let i = 0; i < 5; i++){
                const a0 = i / 5 * (Math.PI / 2) * 1.08 + 0.08, a1 = (i + 1) / 5 * (Math.PI / 2) * 1.08 + 0.08;
                const p = (a, x)=>[
                        x,
                        0.05 + (R * 0.95 + 0.012) * Math.sin(a),
                        (R + 0.012) * Math.cos(a)
                    ];
                b.quad(p(a0, -0.055), p(a0, 0.055), p(a1, 0.055), p(a1, -0.055));
            }
        }));
    const top = 0.05 + R * 0.95;
    return {
        'tower-top': translation(0, top, 0),
        'flag-mount': translation(0, top, 0),
        telescope: rotationY(turn)
    };
}
function pyramid(b, half, eave, rise, skirt) {
    const k = Math.SQRT2;
    b.at(rotationY(Math.PI / 4), ()=>b.lathe(skirt > 0 ? [
            [
                half * k,
                0
            ],
            [
                eave * k,
                -0.02
            ],
            [
                eave * k,
                0.025
            ],
            [
                half * 0.86 * k,
                skirt
            ],
            [
                0,
                rise
            ]
        ] : [
            [
                half * k,
                0
            ],
            [
                eave * k,
                -0.02
            ],
            [
                eave * k,
                0.025
            ],
            [
                0,
                rise
            ]
        ], {
            segments: 4,
            smooth: false
        }));
}
function squareCornice(b, half) {
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.none,
        ink: 'cornice'
    }, ()=>b.boxAt([
            0,
            -0.07,
            0
        ], [
            half * 2 + 0.08,
            0.07,
            half * 2 + 0.08
        ], {
            skip: [
                'top'
            ]
        }));
}
export function spireCap(b, half, look) {
    squareCornice(b, half);
    const rise = MONUMENTS.spireRise * (0.95 + look.vary * 0.12);
    b.with({
        color: look.roof,
        pattern: PATTERN.shingles,
        ink: 'roof'
    }, ()=>pyramid(b, half, half + MONUMENTS.towerEave - 0.02, rise, 0.24));
    const y = rise - 0.02;
    b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.none,
        ink: 'finial'
    }, ()=>{
        ball(b, 0, y + 0.03, 0, 0.045, 0.045, 8);
        b.boxAt([
            0,
            y + 0.06,
            0
        ], [
            0.03,
            0.22,
            0.03
        ]);
        b.boxAt([
            0,
            y + 0.17,
            0
        ], [
            0.14,
            0.03,
            0.03
        ]);
    });
    return tip(y + 0.28);
}
export function pyramidCap(b, half, look) {
    squareCornice(b, half);
    const rise = MONUMENTS.pyramidRise * (0.95 + look.vary * 0.12);
    b.with({
        color: look.roof,
        pattern: PATTERN.shingles,
        ink: 'roof'
    }, ()=>pyramid(b, half, half + MONUMENTS.towerEave, rise, 0));
    return tip(finial(b, rise - 0.015));
}
export function flatCap(b, r, round) {
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.none,
        ink: 'kerb'
    }, ()=>{
        if (round) b.lathe([
            [
                r,
                -0.06
            ],
            [
                r + 0.04,
                -0.045
            ],
            [
                r + 0.04,
                0.03
            ],
            [
                0,
                0.03
            ]
        ], {
            segments: 18
        });
        else b.boxAt([
            0,
            -0.06,
            0
        ], [
            r * 2 + 0.08,
            0.09,
            r * 2 + 0.08
        ], {
            skip: [
                'bottom'
            ]
        });
    });
    return tip(0.03);
}
