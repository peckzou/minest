export const REBUILD_BUDGET_MS = 6;
export function oldestFirst(waiting, changed) {
    const live = new Set(changed);
    return [
        ...new Set([
            ...waiting,
            ...changed
        ])
    ].filter((id)=>live.has(id));
}
export function sameKeys(a, b) {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    for(let i = 0; i < a.length; i++)if (a[i] !== b[i]) return false;
    return true;
}
export function sameAnchors(a, b) {
    const keys = Object.keys(a);
    if (keys.length !== Object.keys(b).length) return false;
    for (const k of keys){
        const n = b[k];
        if (!n || !sameKeys(a[k], n)) return false;
    }
    return true;
}
export function buildWithin(ids, build, budgetMs, clock = ()=>performance.now()) {
    const start = clock();
    for(let i = 0; i < ids.length; i++){
        build(ids[i]);
        if (clock() - start >= budgetMs) return ids.slice(i + 1);
    }
    return [];
}
