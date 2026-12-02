import '../../core/mat4.js';
import { MIST } from '../../gen/airborne.js';
import { MeshBuilder } from '../../gen/mesh.js';
import { smoothBall } from '../../gen/soft.js';
import { PALETTE } from '../../style/palette.js';
export function ball(b, x, y, z, rx, ry = rx, rz = rx, segments = 10, rings = 6) {
    smoothBall(b, x, y, z, rx, ry, rz, segments, rings);
}
export function flatRing(b, y, r0, r1, segments = 24, a0 = 0, a1 = Math.PI * 2) {
    const up = [
        0,
        1,
        0
    ];
    for(let i = 0; i < segments; i++){
        const p = a0 + (a1 - a0) * i / segments;
        const q = a0 + (a1 - a0) * (i + 1) / segments;
        const cp = Math.cos(p), sp = Math.sin(p), cq = Math.cos(q), sq = Math.sin(q);
        b.quad([
            cp * r0,
            y,
            -sp * r0
        ], [
            cp * r1,
            y,
            -sp * r1
        ], [
            cq * r1,
            y,
            -sq * r1
        ], [
            cq * r0,
            y,
            -sq * r0
        ], {
            normals: [
                up,
                up,
                up,
                up
            ]
        });
    }
}
export function seaInk() {
    return new MeshBuilder({
        ink: 'terrain'
    }).inkOf('sea');
}
export function mistPuff(b, look) {
    const a = look % 4 * 1.7 + 0.4;
    b.setColor(PALETTE.white).setPattern(MIST).setInk('mist');
    ball(b, 0, 0, 0, 0.42, 0.36, 0.42, 9, 5);
    ball(b, Math.cos(a) * 0.24, 0.09, Math.sin(a) * 0.24, 0.27, 0.24, 0.27, 7, 4);
}
export function twoSided(b, points) {
    b.polygon(points);
    b.polygon([
        ...points
    ].reverse());
}
