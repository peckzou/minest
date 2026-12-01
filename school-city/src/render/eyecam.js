import { SIZE_X, SIZE_Z } from '../core/grid.js';
import { clampPose, frameOf } from './camera.js';
export const EYE_NEAR = 0.012;
export const EYE_REACH = 150;
export const FOV_MIN = 0.5;
export const FOV_MAX = 120;
export const FLAT_FOV = 12;
const DEG = Math.PI / 180;
export function eyeFrame(pose, width, height) {
    const yaw = pose.yaw * DEG;
    const pitch = Math.max(-89, Math.min(89, pose.pitch)) * DEG;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const forward = [
        -sy * cp,
        sp,
        -cy * cp
    ];
    const right = [
        cy,
        0,
        -sy
    ];
    const up = [
        right[1] * forward[2] - right[2] * forward[1],
        right[2] * forward[0] - right[0] * forward[2],
        right[0] * forward[1] - right[1] * forward[0]
    ];
    const fov = Math.max(FOV_MIN, Math.min(FOV_MAX, pose.fov));
    const tanY = Math.tan(fov * DEG / 2);
    const aspect = width / Math.max(1, height);
    const eye = [
        pose.eye[0],
        pose.eye[1],
        pose.eye[2]
    ];
    const toMid = Math.hypot(eye[0] - SIZE_X / 2, eye[1], eye[2] - SIZE_Z / 2);
    const t = Math.min(1, Math.max(0, (FLAT_FOV - fov) / (FLAT_FOV * 0.75)));
    const tanX = tanY * aspect;
    const corner = Math.sqrt(1 + tanX * tanX + tanY * tanY);
    return {
        eye,
        right,
        up,
        forward,
        tanX,
        tanY,
        near: Math.max(EYE_NEAR, (toMid - EYE_REACH) / corner),
        far: toMid + EYE_REACH,
        focal: height / 2 / tanY,
        flat: t * t * (3 - 2 * t)
    };
}
export function eyeMatchingOrbit(cam, fov, width, height) {
    const pose = clampPose(cam, width / Math.max(1, height));
    const f = frameOf(pose, width, height);
    const fv = Math.max(FOV_MIN, Math.min(FOV_MAX, fov));
    const d = f.halfH / Math.tan(fv * DEG / 2);
    return {
        eye: [
            f.target[0] - f.forward[0] * d,
            f.target[1] - f.forward[1] * d,
            f.target[2] - f.forward[2] * d
        ],
        yaw: pose.yaw,
        pitch: -pose.pitch,
        fov: fv
    };
}
export function eyeProject(f, p, width, height) {
    const d = [
        p[0] - f.eye[0],
        p[1] - f.eye[1],
        p[2] - f.eye[2]
    ];
    const z = d[0] * f.forward[0] + d[1] * f.forward[1] + d[2] * f.forward[2];
    const x = d[0] * f.right[0] + d[1] * f.right[1] + d[2] * f.right[2];
    const y = d[0] * f.up[0] + d[1] * f.up[1] + d[2] * f.up[2];
    const w = Math.max(1e-6, z);
    return [
        (x / (w * f.tanX) + 1) / 2 * width,
        (1 - y / (w * f.tanY)) / 2 * height,
        z
    ];
}
export function eyeRay(f, x, y, width, height) {
    const a = (x / width * 2 - 1) * f.tanX;
    const b = (1 - y / height * 2) * f.tanY;
    const d = [
        f.forward[0] + f.right[0] * a + f.up[0] * b,
        f.forward[1] + f.right[1] * a + f.up[1] * b,
        f.forward[2] + f.right[2] * a + f.up[2] * b
    ];
    const len = Math.hypot(d[0], d[1], d[2]);
    return {
        origin: f.eye,
        dir: [
            d[0] / len,
            d[1] / len,
            d[2] / len
        ]
    };
}
