import { CELL_H, DIR4, keyX, keyY, keyZ } from '../../core/grid.js';
import { compose, multiply, rotationY, scaling, translation } from '../../core/mat4.js';
import { facingFrame } from '../../gen/frames.js';
export const TAU = Math.PI * 2;
export function cellOrigin(cell) {
    return [
        keyX(cell) + 0.5,
        keyY(cell) * CELL_H,
        keyZ(cell) + 0.5
    ];
}
export function wallFrame(dir, r, y) {
    const [dx, dz] = DIR4[dir];
    return facingFrame([
        dx * r,
        y,
        dz * r
    ], dx, dz);
}
export function yawOf(dir) {
    const [dx, dz] = DIR4[dir];
    return rotationY(Math.atan2(dx, dz));
}
function ballProfile(rings) {
    const out = [];
    for(let i = 0; i <= rings; i++){
        const a = i / rings * Math.PI;
        out.push([
            i === 0 || i === rings ? 0 : Math.sin(a),
            -Math.cos(a)
        ]);
    }
    return out;
}
const BALL = ballProfile(6);
const SMALL_BALL = ballProfile(4);
export function ball(b, x, y, z, r, ry = r, segments = 8) {
    b.at(compose(translation(x, y, z), scaling(r, ry, r)), ()=>b.lathe(segments <= 6 ? SMALL_BALL : BALL, {
            segments
        }));
}
export function around(b, n, radius, phase, draw) {
    for(let i = 0; i < n; i++){
        b.at(compose(rotationY(phase + i / n * TAU), translation(0, 0, radius)), ()=>draw(i));
    }
}
export function ring(b, r, y, w, h, segments = 16) {
    b.lathe([
        [
            r - w / 2,
            y
        ],
        [
            r + w / 2,
            y
        ],
        [
            r + w / 2,
            y + h
        ],
        [
            r - w / 2,
            y + h
        ],
        [
            r - w / 2,
            y
        ]
    ], {
        segments
    });
}
export function ownSockets(plan, anchors, owner, world, frames) {
    for (const s of plan.socketsByOwner.get(owner) ?? []){
        const local = frames[s.name ?? s.type];
        if (local) anchors[s.id] = multiply(world, local);
    }
}
export function halfEllipse(lo, hi, base, rise, n) {
    const c = (lo + hi) / 2, a = (hi - lo) / 2;
    const out = [];
    for(let i = 0; i <= n; i++){
        const t = Math.PI * (1 - i / n);
        out.push([
            c + a * Math.cos(t),
            base + rise * Math.sin(t)
        ]);
    }
    return out;
}
