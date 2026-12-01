import { DIR4 } from '../../core/grid.js';
import { rotationY } from '../../core/mat4.js';
import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
import { dab, lump, mixColor, mound, vary, TONE } from '../ground/kit.js';
export { blade, dab, groundNoise, lump, mixColor, mound, post, rngOf, roundedRect, sheet, tube, tuft, vary, TONE, SUN } from '../ground/kit.js';
export function localTone(face) {
    const [zx, zz] = DIR4[face];
    const turn = (w)=>[
            w[0] * zz - w[2] * zx,
            w[1],
            w[0] * zx + w[2] * zz
        ];
    return {
        lit: turn(TONE.lit),
        mid: turn(TONE.mid),
        shade: turn(TONE.shade),
        up: TONE.up
    };
}
export function flowerColors() {
    return [
        PALETTE.red,
        PALETTE.pink,
        PALETTE.yellow,
        PALETTE.white,
        PALETTE.magic
    ];
}
export function clothColors() {
    return [
        PALETTE.red,
        PALETTE.white,
        PALETTE.yellow,
        PALETTE.glass,
        PALETTE.pink,
        PALETTE.leafDark,
        PALETTE.magic
    ];
}
export function lantern(b, size, ink = 'lantern', metal = PALETTE.metal) {
    const w0 = size * 0.31, w1 = size * 0.5, h = size * 1.05;
    b.at(rotationY(Math.PI / 4), ()=>{
        b.with({
            color: metal,
            pattern: PATTERN.metal,
            ink: `${ink}-cap`
        }, ()=>{
            b.lathe([
                [
                    w0 * 1.5,
                    0
                ],
                [
                    w0 * 1.5,
                    size * 0.1
                ]
            ], {
                segments: 4,
                smooth: false,
                capTop: true,
                capBottom: true
            });
        });
        b.with({
            color: PALETTE.yellow,
            pattern: PATTERN.glow,
            ink: `${ink}-glass`
        }, ()=>{
            b.lathe([
                [
                    w0 * 1.2,
                    size * 0.1
                ],
                [
                    w1 * 1.3,
                    size * 0.1 + h
                ]
            ], {
                segments: 4,
                smooth: false
            });
        });
        b.with({
            color: metal,
            pattern: PATTERN.metal,
            ink: `${ink}-cap`
        }, ()=>{
            const y = size * 0.1 + h;
            b.lathe([
                [
                    w1 * 1.75,
                    y
                ],
                [
                    w1 * 0.6,
                    y + size * 0.42
                ],
                [
                    0,
                    y + size * 0.62
                ]
            ], {
                segments: 4,
                smooth: false,
                capBottom: true
            });
        });
    });
    return size * 0.1 + h * 0.5;
}
export function pole(b, r0, r1, y0, y1, segments = 6) {
    b.lathe([
        [
            r0,
            y0
        ],
        [
            r1,
            y1
        ]
    ], {
        segments,
        capTop: true
    });
}
export function cloth(b, outline, z = 0, thickness = 0.012) {
    const front = outline.map(([x, y])=>[
            x,
            y,
            z + thickness / 2
        ]);
    const back = [
        ...outline
    ].reverse().map(([x, y])=>[
            x,
            y,
            z - thickness / 2
        ]);
    b.polygon(front);
    b.polygon(back);
}
export function pot(b, r, h, color = PALETTE.brick, ink = 'pot') {
    b.with({
        color,
        pattern: PATTERN.none,
        ink
    }, ()=>{
        b.lathe([
            [
                r * 0.68,
                0
            ],
            [
                r,
                h * 0.82
            ],
            [
                r * 1.12,
                h * 0.82
            ],
            [
                r * 1.12,
                h
            ],
            [
                r * 0.9,
                h
            ]
        ], {
            segments: 7
        });
    });
    b.with({
        color: PALETTE.trunk,
        pattern: PATTERN.none,
        ink
    }, ()=>b.lathe([
            [
                r * 0.9,
                h
            ],
            [
                0,
                h
            ]
        ], {
            segments: 7
        }));
}
export function posy(b, x, y, z, r, flower, rng, key, ink = 'green', heads = 3) {
    b.with({
        color: vary(PALETTE.leafDark, rng('g', key)),
        pattern: PATTERN.none,
        ink,
        sway: 0.2
    }, ()=>{
        mound(b, x, y, z, r, r * 0.9, r, {
            seg: 6,
            rings: 2,
            normal: TONE.mid
        });
    });
    b.with({
        color: flower,
        pattern: PATTERN.none,
        ink,
        sway: 0.25
    }, ()=>{
        for(let i = 0; i < heads; i++){
            const a = (i / heads + rng('fa', key, i) * 0.25) * Math.PI * 2, d = r * (0.3 + rng('fd', key, i) * 0.3);
            dab(b, x + Math.cos(a) * d, y + r * (0.66 + rng('fy', key, i) * 0.2), z + Math.sin(a) * d, r * 0.5, TONE.lit, 5, r * 0.3);
        }
    });
}
export function stone(b, x, y, z, rx, ry, rz, color, twist = 0) {
    b.with({
        color,
        pattern: PATTERN.rock
    }, ()=>mound(b, x, y, z, rx, ry, rz, {
            seg: 7,
            rings: 2,
            twist
        }));
}
export function bush(b, x, y, z, r, rng, key, color = PALETTE.bush, sway = 0.3) {
    const c = vary(color, rng('bc', key));
    const shade = mixColor(c, PALETTE.leafDark, 0.45);
    b.with({
        color: c,
        pattern: PATTERN.leaves,
        sway
    }, ()=>{
        mound(b, x, y, z, r, r * 0.95, r, {
            seg: 8,
            rings: 3,
            normal: TONE.lit
        });
        const a = rng('ba', key) * Math.PI * 2;
        lump(b, x + Math.cos(a) * r * 0.55, y + r * 0.42, z + Math.sin(a) * r * 0.55, r * 0.6, r * 0.55, r * 0.6, {
            seg: 7,
            rings: 4,
            normal: TONE.lit
        });
    });
    b.with({
        color: shade,
        pattern: PATTERN.leaves,
        sway
    }, ()=>{
        lump(b, x + 0.37 * r * 0.75, y + r * 0.3, z - 0.93 * r * 0.75, r * 0.62, r * 0.5, r * 0.62, {
            seg: 7,
            rings: 4,
            normal: TONE.shade
        });
    });
}
