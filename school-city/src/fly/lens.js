export const FLY_FOV = 62;
export const ACROSS = 50;
const WIDEST = 96;
const HALF = Math.PI / 360;
export function flyFov(aspect) {
    const fov = Math.atan(Math.tan(ACROSS * HALF) / Math.max(1e-3, aspect)) / HALF;
    return Math.min(WIDEST, Math.max(FLY_FOV, fov));
}
