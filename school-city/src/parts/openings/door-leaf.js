import { rotationX, translation } from '../../core/mat4.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
import { archPts, bar, bead, face, rectPts, shrink, slab } from './lib.js';
export const INTERIOR = '#4a3d37';
const LEAF_Z = 0.049;
const LEAF_T = 0.012;
const DEG = Math.PI / 180;
export function hingesOf(kind) {
    switch(kind){
        case 'shop':
            return [
                {
                    hinge: -0.36,
                    z: 0.045,
                    width: 0.2,
                    dir: 1,
                    swing: 110 * DEG
                }
            ];
        case 'double':
            return [
                {
                    hinge: -0.2,
                    z: 0.05,
                    width: 0.2,
                    dir: 1,
                    swing: 100 * DEG
                },
                {
                    hinge: 0.2,
                    z: 0.05,
                    width: 0.2,
                    dir: -1,
                    swing: 100 * DEG
                }
            ];
        case 'tower':
            return [
                {
                    hinge: -0.115,
                    z: 0.045,
                    width: 0.23,
                    dir: 1,
                    swing: 105 * DEG
                }
            ];
        case 'hatch':
            return [];
        default:
            return [
                {
                    hinge: -0.13,
                    z: 0.045,
                    width: 0.26,
                    dir: 1,
                    swing: 110 * DEG
                }
            ];
    }
}
export const HATCH = {
    hinge: -0.17,
    y: 0.05,
    size: 0.34,
    lift: 172 * DEG
};
export function wallInSocket(kind, steps) {
    const rise = 0.16, out = 0.17 + steps * 0.1;
    switch(kind){
        case 'deck':
            return translation(0, 0, -0.3);
        case 'shop':
            return translation(0.26, steps * rise, -(out + 0.2));
        case 'tower':
            return translation(0, 0, -0.24);
        case 'hatch':
            return translation(0, -0.05, 0);
        default:
            return translation(0, steps * rise, -(out + 0.2));
    }
}
export function leafSwing(h, angle) {
    const phi = -h.dir * angle;
    const c = Math.cos(phi), s = Math.sin(phi);
    const hx = h.hinge, hz = h.z;
    return [
        c,
        0,
        -s,
        0,
        0,
        1,
        0,
        0,
        s,
        0,
        c,
        0,
        hx - c * hx - s * hz,
        0,
        hz + s * hx - c * hz,
        1
    ];
}
export function hatchLift(angle) {
    const r = rotationX(-angle);
    const y = HATCH.y, z = HATCH.hinge;
    const c = Math.cos(-angle), s = Math.sin(-angle);
    r[13] = y - c * y + s * z;
    r[14] = z - s * y - c * z;
    return r;
}
export function leafLine(h, angle) {
    return [
        h.hinge,
        h.z,
        h.hinge + h.dir * h.width * Math.cos(angle),
        h.z + h.width * Math.sin(angle)
    ];
}
function knob(b, x, y, z) {
    b.with({
        color: PALETTE.yellow,
        ink: 'knob'
    }, ()=>bead(b, x, y, z, 0.02));
}
export function houseLeafOutline(look) {
    return look === 'arched' ? archPts(0.26, 0.37, 0.0) : rectPts(0.26, 0.505, 0);
}
export function houseLeaf(b, look, accent) {
    const leaf = houseLeafOutline(look);
    b.with({
        color: accent,
        pattern: look === 'plank' ? PATTERN.planksAcross : PATTERN.none,
        ink: 'leaf'
    }, ()=>face(b, leaf, LEAF_Z));
    if (look === 'glazed') {
        b.with({
            color: PALETTE.glass,
            pattern: PATTERN.glass,
            ink: 'leaf'
        }, ()=>face(b, rectPts(0.17, 0.2, 0.26), 0.052));
        b.with({
            ink: 'leaf'
        }, ()=>bar(b, 0, 0.26, 0, 0.46, 0.02, 0.055));
    } else if (look === 'panel') {
        b.with({
            color: accent,
            ink: 'leaf'
        }, ()=>{
            slab(b, -0.085, 0.085, 0.3, 0.45, 0.049, 0.062);
            slab(b, -0.085, 0.085, 0.07, 0.24, 0.049, 0.062);
        });
    } else if (look === 'plank') {
        b.with({
            color: PALETTE.glass,
            pattern: PATTERN.glass,
            ink: 'leaf'
        }, ()=>face(b, [
                [
                    0,
                    0.33
                ],
                [
                    0.045,
                    0.385
                ],
                [
                    0,
                    0.44
                ],
                [
                    -0.045,
                    0.385
                ]
            ], 0.052));
    } else {
        b.with({
            color: PALETTE.glass,
            pattern: PATTERN.glass,
            ink: 'leaf'
        }, ()=>face(b, archPts(0.2, 0, 0.39, 0, 6), 0.052));
        b.with({
            ink: 'leaf'
        }, ()=>bar(b, 0, 0.39, 0, 0.485, 0.018, 0.055));
    }
    knob(b, 0.085, 0.24, 0.058);
}
export const shopLeafOutline = ()=>rectPts(0.2, 0.46, 0.02, -0.26);
export function shopLeaf(b, accent) {
    b.with({
        color: accent,
        ink: 'leaf'
    }, ()=>face(b, shopLeafOutline(), LEAF_Z));
    b.with({
        color: PALETTE.glass,
        pattern: PATTERN.glass,
        ink: 'leaf'
    }, ()=>face(b, rectPts(0.13, 0.22, 0.21, -0.26), 0.052));
    knob(b, -0.19, 0.2, 0.056);
}
export function doubleOutline() {
    return shrink(archPts(0.5, 0.38, 0), 0.05).map(([x, y])=>[
            x,
            Math.max(y, 0.0)
        ]);
}
function half(pts, side) {
    const out = [];
    const inside = (p)=>p[0] * side >= -1e-9;
    for(let i = 0; i < pts.length; i++){
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if (inside(a)) out.push(a);
        if (inside(a) !== inside(b)) {
            const t = a[0] / (a[0] - b[0]);
            out.push([
                0,
                a[1] + (b[1] - a[1]) * t
            ]);
        }
    }
    return out;
}
export function doubleLeaf(b, which) {
    const sides = which === 'both' ? [
        -1,
        1
    ] : which === 'left' ? [
        -1
    ] : [
        1
    ];
    const outline = which === 'both' ? doubleOutline() : half(doubleOutline(), which === 'left' ? -1 : 1);
    b.with({
        color: PALETTE.wood,
        pattern: PATTERN.planks,
        ink: 'leaf'
    }, ()=>face(b, outline, 0.054));
    b.with({
        color: PALETTE.metal,
        ink: 'leaf'
    }, ()=>{
        if (which === 'both') bar(b, 0, 0.02, 0, 0.55, 0.014, 0.058);
        else bar(b, sides[0] * 0.0035, 0.02, sides[0] * 0.0035, 0.55, 0.007, 0.058);
        for (const side of sides)for (const y of [
            0.14,
            0.34
        ])bar(b, side * 0.19, y, side * 0.05, y, 0.022, 0.058);
    });
    for (const side of sides)knob(b, side * 0.035, 0.25, 0.062);
}
export const doubleLeafOutline = (side)=>half(doubleOutline(), side);
export function towerLeafOutline() {
    const w = 0.23, h = 0.435, r = w / 2, n = 7;
    const pts = [
        [
            -r,
            0
        ],
        [
            r,
            0
        ]
    ];
    for(let i = 0; i <= n; i++){
        const a = i / n * Math.PI;
        pts.push([
            r * Math.cos(a),
            h - r + r * Math.sin(a)
        ]);
    }
    return pts;
}
export function doorway(b, outline, z = 0.046) {
    b.with({
        color: INTERIOR,
        pattern: PATTERN.none,
        ink: 'doorway'
    }, ()=>face(b, outline, z));
}
export function leafBody(b, outline, color, front = LEAF_Z) {
    const back = front - LEAF_T;
    b.with({
        color,
        pattern: PATTERN.none,
        ink: 'leaf'
    }, ()=>{
        b.at(rotationX(Math.PI / 2), ()=>b.extrude(outline.map(([x, y])=>[
                    x,
                    -y
                ]), back, front - 0.0005, {
                cap: 'none'
            }));
        face(b, [
            ...outline
        ].reverse(), back);
    });
}
export function hatchLid(b) {
    b.with({
        color: PALETTE.wood,
        pattern: PATTERN.planks,
        ink: 'hatch'
    }, ()=>b.boxAt([
            0,
            0.035,
            0
        ], [
            0.34,
            0.015,
            0.34
        ]));
    b.with({
        color: PALETTE.metal,
        ink: 'hatch-ring'
    }, ()=>b.boxAt([
            0.1,
            0.05,
            0
        ], [
            0.05,
            0.012,
            0.09
        ], {
            skip: [
                'bottom'
            ]
        }));
}
export function hatchFrame(b, trim, hole) {
    b.with({
        color: trim,
        ink: 'hatch-frame'
    }, ()=>b.boxAt([
            0,
            0,
            0
        ], [
            0.42,
            0.035,
            0.42
        ], {
            skip: [
                'bottom'
            ]
        }));
    if (hole) b.with({
        color: INTERIOR,
        pattern: PATTERN.none,
        ink: 'doorway'
    }, ()=>b.boxAt([
            0,
            0.0352,
            0
        ], [
            0.34,
            0.0005,
            0.34
        ], {
            skip: [
                'bottom'
            ]
        }));
}
