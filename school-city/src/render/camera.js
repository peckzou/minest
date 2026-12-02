import { CELL_H, SIZE_X, SIZE_Y, SIZE_Z } from '../core/grid.js';
export const PITCH_MIN = 10;
export const PITCH_MAX = 85;
export const ZOOM_MAX = 14;
export const CAMERA_DISTANCE = 200;
export const CAMERA_NEAR = CAMERA_DISTANCE - 130;
export const CAMERA_FAR = CAMERA_DISTANCE + 130;
const TARGET_MARGIN = 3;
const EASE_RATE = 14;
const DEG = Math.PI / 180;
const clamp = (v, lo, hi)=>Math.min(hi, Math.max(lo, v));
export function zoomMin(aspect) {
    return clamp(aspect * 0.62, 0.22, 0.7);
}
export function clampPose(p, aspect) {
    return {
        yaw: p.yaw,
        pitch: clamp(p.pitch, PITCH_MIN, PITCH_MAX),
        zoom: clamp(p.zoom, zoomMin(aspect), ZOOM_MAX),
        target: [
            clamp(p.target[0], -TARGET_MARGIN, SIZE_X + TARGET_MARGIN),
            clamp(p.target[1], 0, SIZE_Y),
            clamp(p.target[2], -TARGET_MARGIN, SIZE_Z + TARGET_MARGIN)
        ]
    };
}
export function frameOf(pose, width, height) {
    const yaw = pose.yaw * DEG;
    const pitch = pose.pitch * DEG;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const back = [
        cp * sy,
        sp,
        cp * cy
    ];
    const target = [
        pose.target[0],
        pose.target[1] * CELL_H,
        pose.target[2]
    ];
    const halfH = SIZE_Z / 2 / pose.zoom;
    return {
        target,
        right: [
            cy,
            0,
            -sy
        ],
        up: [
            -sp * sy,
            cp,
            -sp * cy
        ],
        forward: [
            -back[0],
            -back[1],
            -back[2]
        ],
        eye: [
            target[0] + back[0] * CAMERA_DISTANCE,
            target[1] + back[1] * CAMERA_DISTANCE,
            target[2] + back[2] * CAMERA_DISTANCE
        ],
        halfW: halfH * (width / Math.max(1, height)),
        halfH
    };
}
const dot = (a, b)=>a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function project(f, p, width, height) {
    const d = [
        p[0] - f.target[0],
        p[1] - f.target[1],
        p[2] - f.target[2]
    ];
    return [
        (dot(d, f.right) / f.halfW + 1) / 2 * width,
        (1 - dot(d, f.up) / f.halfH) / 2 * height
    ];
}
export function rayAt(f, x, y, width, height) {
    const a = (x / width * 2 - 1) * f.halfW;
    const b = (1 - y / height * 2) * f.halfH;
    return {
        origin: [
            f.eye[0] + f.right[0] * a + f.up[0] * b,
            f.eye[1] + f.right[1] * a + f.up[1] * b,
            f.eye[2] + f.right[2] * a + f.up[2] * b
        ],
        dir: f.forward
    };
}
function groundOffset(f, pitchDeg, a, b) {
    const len = Math.hypot(f.up[0], f.up[2]) || 1;
    const stretch = 1 / Math.max(0.17, Math.sin(pitchDeg * DEG));
    return [
        f.right[0] * a + f.up[0] / len * b * stretch,
        f.right[2] * a + f.up[2] / len * b * stretch
    ];
}
export function panPose(pose, dx, dy, width, height) {
    const f = frameOf(pose, width, height);
    const perPixel = f.halfH * 2 / Math.max(1, height);
    const [mx, mz] = groundOffset(f, pose.pitch, -dx * perPixel, dy * perPixel);
    return clampPose({
        ...pose,
        target: [
            pose.target[0] + mx,
            pose.target[1],
            pose.target[2] + mz
        ]
    }, width / Math.max(1, height));
}
export function zoomPose(pose, factor, width, height, x, y) {
    const aspect = width / Math.max(1, height);
    const zoom = clamp(pose.zoom * factor, zoomMin(aspect), ZOOM_MAX);
    if (x === undefined || y === undefined || zoom === pose.zoom) return clampPose({
        ...pose,
        zoom
    }, aspect);
    const f = frameOf(pose, width, height);
    const a = (x / width * 2 - 1) * f.halfW;
    const b = (1 - y / height * 2) * f.halfH;
    const [gx, gz] = groundOffset(f, pose.pitch, a, b);
    const keep = 1 - pose.zoom / zoom;
    return clampPose({
        ...pose,
        zoom,
        target: [
            pose.target[0] + gx * keep,
            pose.target[1],
            pose.target[2] + gz * keep
        ]
    }, aspect);
}
export function easePose(shown, goal, dt) {
    if (!(dt > 0)) return goal;
    const k = 1 - Math.exp(-EASE_RATE * dt);
    const mix = (a, b)=>Math.abs(b - a) < 1e-4 ? b : a + (b - a) * k;
    return {
        yaw: mix(shown.yaw, goal.yaw),
        pitch: mix(shown.pitch, goal.pitch),
        zoom: Math.abs(goal.zoom - shown.zoom) < 1e-4 ? goal.zoom : Math.exp(mix(Math.log(shown.zoom), Math.log(goal.zoom))),
        target: [
            mix(shown.target[0], goal.target[0]),
            mix(shown.target[1], goal.target[1]),
            mix(shown.target[2], goal.target[2])
        ]
    };
}
export function samePose(a, b) {
    return a.yaw === b.yaw && a.pitch === b.pitch && a.zoom === b.zoom && a.target[0] === b.target[0] && a.target[1] === b.target[1] && a.target[2] === b.target[2];
}
export function columnTops(cells) {
    const high = new Map();
    for (const c of cells){
        const col = c & 0xffff, y = c >> 16;
        if ((high.get(col) ?? -1) < y) high.set(col, y);
    }
    return [
        ...high
    ].map(([col, y])=>[
            (col & 255) + 0.5,
            (y + 1) * CELL_H + ROOF,
            (col >> 8) + 0.5
        ]);
}
const ROOF = 1.5;
export function fitTops(pose, tops, width, height) {
    const f = frameOf(pose, width, height);
    const margin = f.halfH * 0.06;
    let hi = -Infinity;
    for (const p of tops)hi = Math.max(hi, dot([
        p[0] - f.target[0],
        p[1] - f.target[1],
        p[2] - f.target[2]
    ], f.up));
    if (hi + margin <= f.halfH) return pose;
    const aspect = width / Math.max(1, height);
    const zoom = Math.max(zoomMin(aspect), SIZE_Z / (hi + margin + f.halfH));
    const centre = hi + margin - SIZE_Z / 2 / zoom;
    return clampPose({
        ...pose,
        zoom,
        target: [
            pose.target[0],
            pose.target[1] + centre / f.up[1] / CELL_H,
            pose.target[2]
        ]
    }, aspect);
}
export function pixelsPerUnit(pose, height) {
    return height * pose.zoom / SIZE_Z;
}
