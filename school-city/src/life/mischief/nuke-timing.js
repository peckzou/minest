export const NUKE_TIME = {
    whiteout: 0.07,
    lightBack: 0.55,
    waveReach: 26,
    waveTime: 0.85,
    swell: 0.45,
    lift: 0.5,
    riseTime: 7,
    height: 14,
    fireOut: 6,
    grey: 12,
    thinFrom: 16,
    gone: 42
};
export function waveRadius(t) {
    if (t <= 0) return 0;
    const u = Math.min(1, t / NUKE_TIME.waveTime);
    return NUKE_TIME.waveReach * (1 - (1 - u) ** 2.4);
}
export const easeOut = (u)=>1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
export function riseHeight(t) {
    if (t < NUKE_TIME.lift) return 0;
    const u = (t - NUKE_TIME.lift) / NUKE_TIME.riseTime;
    return NUKE_TIME.height * (1 - (1 - Math.min(1, u)) ** 3.2) + (u > 1 ? Math.min(1.2, (u - 1) * 0.6) : 0);
}
