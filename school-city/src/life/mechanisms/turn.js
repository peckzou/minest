const byStage = new WeakMap();
export function capTurnOf(stage, mill) {
    if (mill === undefined) return null;
    return byStage.get(stage)?.get(mill) ?? null;
}
export function capTurnTable(stage) {
    let t = byStage.get(stage);
    if (!t) byStage.set(stage, t = new Map());
    return t;
}
