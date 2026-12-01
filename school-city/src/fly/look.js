export const LOOK_RATE = 0.16;
export const LOOK_SPIKE = 400;
export const newLook = ()=>({
        dx: 0,
        dy: 0
    });
export function addLook(sum, dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.abs(dx) > LOOK_SPIKE || Math.abs(dy) > LOOK_SPIKE) return false;
    sum.dx += dx;
    sum.dy += dy;
    return true;
}
export const DRAG_RATE = 2.5;
export function addDrag(sum, dx, dy) {
    sum.dx += dx * DRAG_RATE;
    sum.dy += dy * DRAG_RATE;
}
const wrap = (a)=>((a + 180) % 360 + 360) % 360 - 180;
export function applyLook(eye, sum) {
    if (sum.dx !== 0) eye.yaw = wrap(eye.yaw - sum.dx * LOOK_RATE);
    if (sum.dy !== 0) eye.pitch = Math.max(-89, Math.min(89, eye.pitch - sum.dy * LOOK_RATE));
    sum.dx = 0;
    sum.dy = 0;
}
