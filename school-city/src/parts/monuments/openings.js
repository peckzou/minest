import { translation } from '../../core/mat4.js';
import { PATTERN } from '../../gen/mesh.js';
import { rand } from '../../core/rand.js';
import { PALETTE } from '../../style/palette.js';
import { INTERIOR } from '../openings/door-leaf.js';
import { ball, TAU } from './kit.js';
function roundHead(w, h, z, x0 = 0, y0 = 0, n = 6) {
    const r = w / 2;
    const pts = [
        [
            x0 - r,
            y0,
            z
        ],
        [
            x0 + r,
            y0,
            z
        ]
    ];
    for(let i = 0; i <= n; i++){
        const a = i / n * Math.PI;
        pts.push([
            x0 + r * Math.cos(a),
            y0 + h - r + r * Math.sin(a),
            z
        ]);
    }
    return pts;
}
function roundHeadBlock(b, w, h, depth, x0 = 0, y0 = 0, n = 6) {
    const face = roundHead(w, h, depth, x0, y0, n);
    b.polygon(face);
    for(let i = 0; i < face.length; i++){
        const p = face[i], q = face[(i + 1) % face.length];
        if (i === 0 && y0 === 0) continue;
        b.quad([
            p[0],
            p[1],
            0
        ], [
            q[0],
            q[1],
            0
        ], q, p);
    }
}
export function slitWindow(b, id, stone, scale = 1) {
    const w = 0.17 * scale, h = 0.3 * scale;
    b.with({
        color: stone,
        pattern: PATTERN.none,
        ink: `${id}-frame`
    }, ()=>{
        roundHeadBlock(b, w, h, 0.035, 0, 0.001);
        b.box([
            -w / 2 - 0.025,
            -0.035,
            0
        ], [
            w / 2 + 0.025,
            0,
            0.07
        ]);
    });
    b.with({
        color: PALETTE.glass,
        pattern: PATTERN.glass,
        ink: `${id}-pane`
    }, ()=>{
        b.polygon(roundHead(w - 0.075 * scale, h - 0.055 * scale, 0.04, 0, 0.012, 5));
    });
    return {
        window: translation(0, 0, 0.07)
    };
}
export function arrowSlit(b, id, stone) {
    b.with({
        color: stone,
        pattern: PATTERN.none,
        ink: `${id}-frame`
    }, ()=>b.box([
            -0.055,
            0,
            0
        ], [
            0.055,
            0.34,
            0.03
        ], {
            skip: [
                'n'
            ]
        }));
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: `${id}-slot`
    }, ()=>{
        b.quad([
            -0.018,
            0.03,
            0.034
        ], [
            0.018,
            0.03,
            0.034
        ], [
            0.018,
            0.31,
            0.034
        ], [
            -0.018,
            0.31,
            0.034
        ]);
        b.quad([
            -0.05,
            0.19,
            0.034
        ], [
            0.05,
            0.19,
            0.034
        ], [
            0.05,
            0.225,
            0.034
        ], [
            -0.05,
            0.225,
            0.034
        ]);
    });
}
export function towerDoor(b, stone, leaf, steps = 0, moving = false) {
    b.with({
        color: stone,
        pattern: PATTERN.none,
        ink: 'door-frame'
    }, ()=>roundHeadBlock(b, 0.34, 0.5, 0.042, 0, 0, 8));
    if (moving) b.with({
        color: INTERIOR,
        pattern: PATTERN.none,
        ink: 'doorway'
    }, ()=>b.polygon(roundHead(0.23, 0.435, 0.046, 0, 0, 7)));
    else towerLeaf(b, leaf);
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.none,
        ink: 'door-step'
    }, ()=>{
        b.boxAt([
            0,
            0,
            0.09
        ], [
            0.42,
            0.05,
            0.18
        ], {
            skip: [
                'bottom'
            ]
        });
        for(let i = 1; i <= steps; i++)b.boxAt([
            0,
            -i * 0.1,
            0.09 + i * 0.07
        ], [
            0.42,
            0.1,
            0.18 + i * 0.14
        ], {
            skip: [
                'bottom'
            ]
        });
    });
    return {
        door: translation(0, 0, 0.24)
    };
}
const TOWER_DOORS = [
    PALETTE.redDark,
    PALETTE.wood,
    PALETTE.glass,
    PALETTE.leafDark
];
export function towerLeafColor(kind, seed) {
    if (kind === 'lighthouse') return PALETTE.glass;
    if (kind === 'marble') return PALETTE.wood;
    return TOWER_DOORS[Math.floor(rand(seed, 'door') * TOWER_DOORS.length)];
}
export function towerLeaf(b, leaf) {
    b.with({
        color: leaf,
        pattern: PATTERN.planksAcross,
        ink: 'door-leaf'
    }, ()=>b.polygon(roundHead(0.23, 0.435, 0.05, 0, 0, 7)));
    b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.none,
        ink: 'door-knob'
    }, ()=>ball(b, 0.06, 0.2, 0.058, 0.02, 0.02, 6));
}
export const BELL_PIVOT = 0.44;
export function bellShape(b) {
    b.lathe([
        [
            0.15,
            -0.25
        ],
        [
            0.135,
            -0.225
        ],
        [
            0.1,
            -0.16
        ],
        [
            0.085,
            -0.06
        ],
        [
            0.045,
            -0.01
        ],
        [
            0,
            0
        ]
    ], {
        segments: 10,
        capBottom: true
    });
}
export function clockHands(b, radius, hour, which = 'both') {
    const hand = (angle, len, w)=>{
        const c = Math.sin(angle), s = Math.cos(angle);
        const px = s * w, py = -c * w;
        b.quad([
            -px,
            -py,
            0.05
        ], [
            px,
            py,
            0.05
        ], [
            c * len + px,
            s * len + py,
            0.05
        ], [
            c * len - px,
            s * len - py,
            0.05
        ]);
    };
    if (which !== 'minute') hand(hour / 12 * TAU, radius * 0.45, 0.016);
    if (which !== 'hour') hand(hour * 12 % 12 / 12 * TAU, radius * 0.68, 0.012);
}
export function clockFace(b, id, radius, hour, hands = true) {
    const disc = (r, z, n = 16)=>{
        const pts = [];
        for(let i = 0; i < n; i++)pts.push([
            r * Math.cos(i / n * TAU),
            r * Math.sin(i / n * TAU),
            z
        ]);
        return pts;
    };
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: `${id}-rim`
    }, ()=>{
        const rim = disc(radius, 0.04);
        b.polygon(rim);
        for(let i = 0; i < rim.length; i++){
            const p = rim[i], q = rim[(i + 1) % rim.length];
            b.quad([
                p[0],
                p[1],
                0
            ], [
                q[0],
                q[1],
                0
            ], q, p);
        }
    });
    b.setInk(`${id}-dial`);
    b.with({
        color: PALETTE.white,
        pattern: PATTERN.glow
    }, ()=>b.polygon(disc(radius - 0.035, 0.045)));
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none
    }, ()=>{
        for(let i = 0; i < 4; i++){
            const a = i / 4 * TAU;
            const c = Math.sin(a), s = Math.cos(a), r0 = radius - 0.075, r1 = radius - 0.045;
            b.quad([
                c * r0 - s * 0.012,
                s * r0 + c * 0.012,
                0.048
            ], [
                c * r0 + s * 0.012,
                s * r0 - c * 0.012,
                0.048
            ], [
                c * r1 + s * 0.012,
                s * r1 - c * 0.012,
                0.048
            ], [
                c * r1 - s * 0.012,
                s * r1 + c * 0.012,
                0.048
            ]);
        }
        if (hands) clockHands(b, radius, hour);
    });
    return {
        'clock-hands': translation(0, 0, 0.05)
    };
}
export function doveHoles(b, id, stone) {
    b.with({
        color: stone,
        pattern: PATTERN.none,
        ink: `${id}-ledge`
    }, ()=>{
        b.box([
            -0.2,
            0.12,
            0
        ], [
            0.2,
            0.15,
            0.075
        ]);
        b.box([
            -0.14,
            0.36,
            0
        ], [
            0.14,
            0.39,
            0.065
        ]);
    });
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: `${id}-holes`
    }, ()=>{
        for (const [x, y] of [
            [
                -0.11,
                0.15
            ],
            [
                0,
                0.15
            ],
            [
                0.11,
                0.15
            ],
            [
                -0.055,
                0.39
            ],
            [
                0.055,
                0.39
            ]
        ]){
            b.polygon(roundHead(0.065, 0.1, 0.012, x, y, 4));
        }
    });
    return {
        perch: translation(0, 0.15, 0.06)
    };
}
