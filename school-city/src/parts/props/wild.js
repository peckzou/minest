import { PATTERN } from '../../gen/mesh.js';
import { PALETTE } from '../../style/palette.js';
import { blade, lump, mixColor, mound, vary, TONE } from './kit.js';
export function longGrass(r) {
    return vary(mixColor(PALETTE.bush, PALETTE.leafDark, 0.2), r);
}
export function grassClump(b, x, y, z, h, rng, key, blades = 3) {
    for(let i = 0; i < blades; i++){
        const a = (i / blades + rng('ga', key, i) * 0.25) * Math.PI * 2;
        const lean = h * (0.35 + rng('gl', key, i) * 0.35), hh = h * (0.75 + rng('gh', key, i) * 0.45);
        const dx = Math.cos(a), dz = Math.sin(a);
        const pts = [
            [
                x,
                y,
                z
            ],
            [
                x + dx * lean * 0.4,
                y + hh * 0.55,
                z + dz * lean * 0.4
            ],
            [
                x + dx * lean,
                y + hh,
                z + dz * lean
            ]
        ];
        b.setSway((_px, py)=>Math.min(1, Math.max(0, (py - y) / h)) * 0.5);
        blade(b, pts, [
            h * 0.3,
            h * 0.24,
            0.006
        ], [
            -dz,
            0.3,
            dx
        ], TONE.lit, TONE.lit);
    }
    b.setSway(0);
}
export function wildflower(b, x, y, z, h, color, _stem, size = 0.042) {
    b.setSway(0.3);
    b.with({
        color
    }, ()=>{
        lump(b, x, y + h, z, size, size * 0.7, size, {
            seg: 6,
            rings: 3,
            normal: TONE.lit
        });
    });
    b.setSway(0);
}
export function rock(b, x, y, z, r, rng, key) {
    const c = vary(PALETTE.rock, rng('rc', key), 1.4);
    const rx = r * (0.85 + rng('rx', key) * 0.4), rz = r * (0.75 + rng('rz', key) * 0.4), ry = r * (0.55 + rng('ry', key) * 0.3);
    b.with({
        color: c,
        pattern: PATTERN.rock
    }, ()=>mound(b, x, y - ry * 0.12, z, rx, ry, rz, {
            seg: 6,
            rings: 2,
            twist: rng('rt', key) * 3
        }));
}
