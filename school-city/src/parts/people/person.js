import { rand } from '../../core/rand.js';
import { compose, rotationX, scaling, translation } from '../../core/mat4.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { smoothBall, smoothLathe, soft } from '../../gen/soft.js';
import { PALETTE } from '../../style/palette.js';
import { PERSON } from '../../style/people.js';
const pickOf = (items, r)=>items[Math.min(items.length - 1, Math.floor(r * items.length))];
export function lookOf(seed, child = false) {
    const r = (...p)=>rand(seed, 'look', ...p);
    const top = pickOf(PERSON.tops, r('top'));
    let bottom = pickOf(PERSON.bottoms, r('bottom'));
    if (bottom === top) bottom = PERSON.bottoms[0];
    const hairRoll = r('hair-style');
    const hairStyle = hairRoll < 0.36 ? 'short' : hairRoll < 0.6 ? 'bob' : hairRoll < 0.76 ? 'bun' : hairRoll < 0.94 ? 'long' : 'bald';
    const hatRoll = r('hat');
    const hat = hatRoll < 0.14 ? 'straw' : hatRoll < 0.24 ? 'cap' : hatRoll < 0.3 ? 'bobble' : 'none';
    return {
        skin: pickOf(PERSON.skin, r('skin')),
        hair: pickOf(PERSON.hair, r('hair')),
        top,
        bottom,
        hairStyle,
        hat,
        hatColor: pickOf(PERSON.hats, r('hat-colour')),
        dress: r('dress') < 0.34,
        child,
        scale: PERSON.height / DESIGN_HEIGHT * (child ? PERSON.child * (0.92 + r('size') * 0.16) : 0.95 + r('size') * 0.1),
        girth: 0.92 + r('girth') * 0.18
    };
}
export function soldierLook(seed, tabard) {
    const look = lookOf(seed, false);
    return {
        ...look,
        top: tabard,
        bottom: PALETTE.metal,
        hat: 'helmet',
        hatColor: '#8d8e99',
        dress: false,
        hairStyle: 'short',
        girth: 1,
        scale: PERSON.height / DESIGN_HEIGHT
    };
}
export const DESIGN_HEIGHT = 0.42;
export function rigOf(look) {
    const head = PERSON.head * (look.child ? 1.12 : 1);
    return {
        hipY: 0.128,
        hipX: 0.031 * look.girth,
        shoulderY: 0.25,
        shoulderX: 0.064 * look.girth,
        headY: DESIGN_HEIGHT - PERSON.head,
        head,
        leg: 0.128,
        arm: 0.108
    };
}
function arc(radius, cy, a0, a1, steps) {
    const out = [];
    for(let i = steps; i >= 0; i--){
        const a = a0 + (a1 - a0) * i / steps;
        out.push([
            Math.max(0, radius * Math.sin(a)),
            cy + radius * Math.cos(a)
        ]);
    }
    return out;
}
const SHOE = PALETTE.metal;
function leg(b, look, rig) {
    const w = 0.044 * look.girth, d = 0.05, len = rig.leg;
    b.setInk('body').setPattern(PATTERN.none);
    b.setColor(look.dress ? look.skin : look.bottom);
    b.box([
        -w / 2,
        -len + 0.03,
        -d / 2
    ], [
        w / 2,
        0,
        d / 2
    ], {
        skip: [
            'top',
            'bottom'
        ]
    });
    b.setColor(SHOE);
    b.box([
        -w / 2 - 0.002,
        -len,
        -d / 2 - 0.002
    ], [
        w / 2 + 0.002,
        -len + 0.03,
        d / 2 + 0.026
    ]);
}
function arm(b, look, rig) {
    const w = 0.03, d = 0.036, len = rig.arm, hand = 0.03;
    b.setInk('body').setPattern(PATTERN.none);
    b.setColor(look.top);
    b.box([
        -w / 2,
        -len + hand,
        -d / 2
    ], [
        w / 2,
        0.012,
        d / 2
    ], {
        skip: [
            'bottom'
        ]
    });
    b.setColor(look.skin);
    b.box([
        -w / 2,
        -len + hand * 0.55,
        -d / 2
    ], [
        w / 2,
        -len + hand,
        d / 2
    ], {
        skip: [
            'top',
            'bottom'
        ]
    });
    smoothBall(b, 0, -len + hand * 0.45, 0, w * 0.62, hand * 0.5, d * 0.55, 5, 3);
}
function body(b, look, rig) {
    const g = look.girth;
    const segs = 10;
    b.setInk('body').setPattern(PATTERN.none);
    b.at(scaling(g, 1, 0.8), ()=>{
        if (look.dress) {
            b.setColor(look.top);
            smoothLathe(b, [
                [
                    0,
                    0.062
                ],
                [
                    0.082,
                    0.066
                ],
                [
                    0.074,
                    0.12
                ],
                [
                    0.056,
                    0.2
                ],
                [
                    0.05,
                    0.25
                ],
                [
                    0.03,
                    0.283
                ],
                [
                    0,
                    0.29
                ]
            ], {
                segments: segs,
                crease: 1.2
            });
        } else {
            b.setColor(look.bottom);
            smoothLathe(b, [
                [
                    0,
                    0.098
                ],
                [
                    0.05,
                    0.102
                ],
                [
                    0.058,
                    0.152
                ]
            ], {
                segments: segs,
                crease: 1.2
            });
            b.setColor(look.top);
            smoothLathe(b, [
                [
                    0.058,
                    0.152
                ],
                [
                    0.057,
                    0.21
                ],
                [
                    0.05,
                    0.25
                ],
                [
                    0.03,
                    0.283
                ],
                [
                    0,
                    0.29
                ]
            ], {
                segments: segs,
                crease: 1.2
            });
        }
    });
    const r = rig.head, cy = rig.headY;
    const hs = HEAD_SEGMENTS;
    const hr = r * 1.08;
    soft(b, {
        ink: 'head'
    }, (s)=>{
        const tilt = (rad, fn)=>{
            s.at(compose(translation(0, cy, 0), rotationX(-rad), translation(0, -cy, 0)), fn);
        };
        s.b.setColor(look.skin);
        s.ball(0, cy, 0, r, r, r, hs, 6);
        s.b.setColor(look.hair);
        switch(look.hairStyle){
            case 'short':
                tilt(0.42, ()=>s.b.lathe(arc(hr, cy, 0, 1.55, 4), {
                        segments: hs
                    }));
                break;
            case 'bob':
                tilt(0.62, ()=>s.b.lathe(arc(hr * 1.03, cy, 0, 1.95, 5), {
                        segments: hs
                    }));
                break;
            case 'bun':
                tilt(0.42, ()=>s.b.lathe(arc(hr, cy, 0, 1.55, 4), {
                        segments: hs
                    }));
                s.ball(0, cy + r * 0.86, -r * 0.62, r * 0.42, r * 0.42, r * 0.42, 8, 5);
                break;
            case 'long':
                tilt(0.5, ()=>s.b.lathe(arc(hr, cy, 0, 1.7, 4), {
                        segments: hs
                    }));
                s.hold(0, cy - r * 0.55, -r * 0.1, hr, r * 1.45, hr);
                s.b.lathe([
                    [
                        hr * 0.86,
                        rig.shoulderY - 0.012
                    ],
                    [
                        hr * 1.02,
                        cy - r * 0.3
                    ],
                    [
                        hr,
                        cy + r * 0.2
                    ]
                ], {
                    segments: hs,
                    start: Math.PI + 0.25,
                    sweep: Math.PI - 0.5
                });
                break;
            case 'bald':
                break;
        }
        if (look.hat === 'cap') {
            s.b.setColor(look.hatColor);
            tilt(0.16, ()=>s.b.lathe(arc(hr * 1.06, cy, 0, 1.25, 4), {
                    segments: hs
                }));
        } else if (look.hat === 'bobble') {
            s.b.setColor(look.hatColor);
            tilt(0.2, ()=>s.b.lathe([
                    [
                        hr * 1.08,
                        cy + r * 0.28
                    ],
                    [
                        hr * 1.02,
                        cy + r * 0.6
                    ],
                    [
                        hr * 0.6,
                        cy + r + 0.018
                    ],
                    [
                        0,
                        cy + r + 0.03
                    ]
                ], {
                    segments: hs
                }));
        }
    });
    if (look.hat !== 'none') {
        b.setInk('head').setColor(look.hatColor);
        const top = cy + r;
        if (look.hat === 'straw') {
            const y = top - r * 0.5;
            smoothLathe(b, [
                [
                    r * 1.62,
                    y
                ],
                [
                    r * 1.62,
                    y + 0.012
                ],
                [
                    r * 0.86,
                    y + 0.016
                ],
                [
                    r * 0.74,
                    y + r * 0.62
                ],
                [
                    0,
                    y + r * 0.7
                ]
            ], {
                segments: hs,
                crease: 0.9
            });
            b.lathe([
                [
                    0,
                    y
                ],
                [
                    r * 1.62,
                    y
                ]
            ], {
                segments: hs
            });
        } else if (look.hat === 'cap') {
            b.box([
                -r * 0.62,
                cy + r * 0.34,
                r * 0.5
            ], [
                r * 0.62,
                cy + r * 0.46,
                r * 1.5
            ]);
        } else if (look.hat === 'helmet') {
            const y = cy + r * 0.18;
            smoothLathe(b, [
                [
                    r * 1.45,
                    y
                ],
                [
                    r * 1.45,
                    y + 0.01
                ],
                [
                    r * 1.08,
                    y + 0.014
                ],
                [
                    r * 1.08,
                    y + r * 0.55
                ],
                [
                    r * 0.7,
                    top + 0.012
                ],
                [
                    0,
                    top + 0.02
                ]
            ], {
                segments: hs,
                crease: 0.9
            });
            b.lathe([
                [
                    0,
                    y
                ],
                [
                    r * 1.45,
                    y
                ]
            ], {
                segments: hs
            });
            b.lathe([
                [
                    0.008,
                    top + 0.018
                ],
                [
                    0,
                    top + 0.05
                ]
            ], {
                segments: 5
            });
        } else if (look.hat === 'bobble') {
            b.setColor(PALETTE.white);
            smoothBall(b, 0, top + 0.04, -0.01, r * 0.3, r * 0.3, r * 0.3, 7, 4);
        }
    }
}
const HEAD_SEGMENTS = 12;
export function buildPerson(look, ink) {
    const rig = rigOf(look);
    const piece = (draw)=>{
        const b = new MeshBuilder({
            ink
        });
        draw(b);
        return b.build();
    };
    return {
        body: piece((b)=>body(b, look, rig)),
        legL: piece((b)=>leg(b, look, rig)),
        legR: piece((b)=>leg(b, look, rig)),
        armL: piece((b)=>arm(b, look, rig)),
        armR: piece((b)=>arm(b, look, rig))
    };
}
export const PIECES = [
    'body',
    'legL',
    'legR',
    'armL',
    'armR'
];
export function assemblePerson(meshes, matrices, into) {
    PIECES.forEach((p, i)=>into.add(meshes[p], matrices[i]));
    return into;
}
