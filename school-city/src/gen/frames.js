import { CELL_H, DIR4, keyX, keyY, keyZ, unedge } from '../core/grid.js';
import { frame, positionOf } from '../core/mat4.js';
export const SLOT_INSET = 0.35;
const UP = [
    0,
    1,
    0
];
export function facingFrame(origin, dx, dz) {
    const len = Math.hypot(dx, dz) || 1;
    const zx = dx / len;
    const zz = dz / len;
    return frame(origin, [
        zz,
        0,
        -zx
    ], UP, [
        zx,
        0,
        zz
    ]);
}
export function cellFrame(cell) {
    return frame([
        keyX(cell) + 0.5,
        keyY(cell) * CELL_H,
        keyZ(cell) + 0.5
    ], [
        1,
        0,
        0
    ], UP, [
        0,
        0,
        1
    ]);
}
export function faceFrame(cell, dir, lift = 0) {
    const [dx, dz] = DIR4[dir];
    return facingFrame([
        keyX(cell) + 0.5 + 0.5 * dx,
        keyY(cell) * CELL_H + lift,
        keyZ(cell) + 0.5 + 0.5 * dz
    ], dx, dz);
}
export function edgeFrame(edge) {
    const { cell, side } = unedge(edge);
    return faceFrame(cell, side === 'E' ? 1 : 2);
}
const SLOT_OFFSET = {
    c: [
        0,
        0
    ],
    n: [
        0,
        -1
    ],
    e: [
        1,
        0
    ],
    s: [
        0,
        1
    ],
    w: [
        -1,
        0
    ],
    ne: [
        1,
        -1
    ],
    se: [
        1,
        1
    ],
    sw: [
        -1,
        1
    ],
    nw: [
        -1,
        -1
    ]
};
export function slotFrame(cell, pos, face) {
    const [ox, oz] = SLOT_OFFSET[pos];
    const origin = [
        keyX(cell) + 0.5 + ox * SLOT_INSET,
        keyY(cell) * CELL_H,
        keyZ(cell) + 0.5 + oz * SLOT_INSET
    ];
    if (face !== undefined) return facingFrame(origin, DIR4[face][0], DIR4[face][1]);
    if (pos === 'c') return facingFrame(origin, 0, 1);
    return facingFrame(origin, -ox, -oz);
}
export function featureFrame(f) {
    if (f.cell !== undefined) return f.dir !== undefined ? faceFrame(f.cell, f.dir) : cellFrame(f.cell);
    if (f.edge !== undefined) return edgeFrame(f.edge);
    return null;
}
export function socketFallbackFrame(s) {
    if (s.dir !== undefined) return faceFrame(s.cell, s.dir, CELL_H / 2);
    return frame([
        keyX(s.cell) + 0.5,
        (keyY(s.cell) + 1) * CELL_H,
        keyZ(s.cell) + 0.5
    ], [
        1,
        0,
        0
    ], UP, [
        0,
        0,
        1
    ]);
}
export function anchorFrame(at, sockets) {
    if ('socket' in at) {
        const m = sockets(at.socket);
        return m ? {
            frame: Array.from(m),
            span: 0
        } : null;
    }
    if ('from' in at) {
        const a = sockets(at.from);
        const b = sockets(at.to);
        if (!a || !b) return null;
        const p = positionOf(a);
        const q = positionOf(b);
        const d = [
            q[0] - p[0],
            q[1] - p[1],
            q[2] - p[2]
        ];
        const span = Math.hypot(d[0], d[1], d[2]);
        if (span === 0) return {
            frame: Array.from(a),
            span: 0
        };
        const x = [
            d[0] / span,
            d[1] / span,
            d[2] / span
        ];
        let z = [
            -x[2],
            0,
            x[0]
        ];
        const zl = Math.hypot(z[0], z[2]);
        z = zl < 1e-6 ? [
            0,
            0,
            1
        ] : [
            z[0] / zl,
            0,
            z[2] / zl
        ];
        const y = [
            z[1] * x[2] - z[2] * x[1],
            z[2] * x[0] - z[0] * x[2],
            z[0] * x[1] - z[1] * x[0]
        ];
        return {
            frame: frame(p, x, y, z),
            span
        };
    }
    return {
        frame: slotFrame(at.cell, at.pos, at.face),
        span: 0
    };
}
