const byStage = new WeakMap();
export function setOccupied(stage, house, home) {
    let t = byStage.get(stage);
    if (!t) byStage.set(stage, t = new Map());
    t.set(house, home);
}
export function isOccupied(stage, house) {
    if (house === undefined) return true;
    return byStage.get(stage)?.get(house) ?? true;
}
export function clearOccupancy(stage) {
    byStage.delete(stage);
}
const glows = new WeakMap();
export function setHouseGlow(stage, house, level, dark = 0) {
    let t = glows.get(stage);
    if (!t) glows.set(stage, t = new Map());
    const g = t.get(house);
    if (g) {
        g.level = level;
        g.dark = dark;
    } else t.set(house, {
        level,
        dark
    });
}
export function houseGlowOf(stage, house) {
    if (house === undefined) return 1;
    return glows.get(stage)?.get(house)?.level ?? 1;
}
export function houseDarkOf(stage, house) {
    if (house === undefined) return 0;
    return glows.get(stage)?.get(house)?.dark ?? 0;
}
