const byStage = new WeakMap();
export function carryOf(stage, structure) {
    if (structure === undefined) return null;
    return byStage.get(stage)?.get(structure) ?? null;
}
export function carryTable(stage) {
    let t = byStage.get(stage);
    if (!t) byStage.set(stage, t = new Map());
    return t;
}
