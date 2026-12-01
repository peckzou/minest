const peals = new WeakMap();
export function ringPeal(stage, seconds) {
    peals.set(stage, {
        at: seconds
    });
}
export function pealAt(stage) {
    return peals.get(stage)?.at ?? null;
}
