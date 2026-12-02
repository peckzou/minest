const censuses = new WeakMap();
function censusFor(signals) {
    let c = censuses.get(signals);
    if (!c) {
        const counts = new Map();
        c = {
            ready: false,
            version: 0,
            counts,
            homes: counts,
            at: (home)=>counts.get(home) ?? 0,
            lit: (home)=>(counts.get(home) ?? 0) > 0
        };
        censuses.set(signals, c);
    }
    return c;
}
export function homeCensus(signals) {
    return censusFor(signals);
}
export function recordHome(signals, home, count) {
    const c = censusFor(signals);
    if (c.counts.get(home) === count) return;
    c.counts.set(home, count);
    c.version++;
}
export function markCensusReady(signals) {
    const c = censusFor(signals);
    if (!c.ready) {
        c.ready = true;
        c.version++;
    }
}
