import { buildWalk, nodeCentre, pieceAt } from './walk.js';
const STEP = 0.05;
const scratch = {
    x: 0,
    y: 0,
    z: 0,
    dx: 0,
    dz: 0
};
export function outdoors(nav, route) {
    return route.links.every((l)=>nav.links[l].via !== 'interior');
}
export function trackOf(nav, routes, loop) {
    const t = {
        x: [],
        y: [],
        z: [],
        s: [],
        length: 0,
        loop,
        node: []
    };
    for (const route of routes){
        if (!route || route.nodes.length === 0) return null;
        const pieces = buildWalk(nav, route, {
            lane: 0,
            from: nodeCentre(nav, route.nodes[0]),
            to: nodeCentre(nav, route.nodes[route.nodes.length - 1])
        });
        for (const p of pieces){
            const n = Math.max(1, Math.ceil(p.length / STEP));
            for(let i = t.x.length === 0 ? 0 : 1; i <= n; i++){
                pieceAt(p, i / n, scratch);
                const k = t.x.length;
                if (k > 0) {
                    const d = Math.hypot(scratch.x - t.x[k - 1], scratch.z - t.z[k - 1]);
                    if (d < 1e-6) continue;
                    t.length += d;
                }
                t.x.push(scratch.x);
                t.y.push(scratch.y);
                t.z.push(scratch.z);
                t.s.push(t.length);
                t.node.push(p.node);
            }
        }
    }
    return t.x.length >= 2 ? t : null;
}
export function trackAt(t, s, out) {
    if (t.loop) s = (s % t.length + t.length) % t.length;
    else s = Math.max(0, Math.min(t.length, s));
    let lo = 0, hi = t.s.length - 1;
    while(hi - lo > 1){
        const mid = lo + hi >> 1;
        if (t.s[mid] <= s) lo = mid;
        else hi = mid;
    }
    const seg = t.s[hi] - t.s[lo] || 1;
    const k = Math.max(0, Math.min(1, (s - t.s[lo]) / seg));
    out.x = t.x[lo] + (t.x[hi] - t.x[lo]) * k;
    out.y = t.y[lo] + (t.y[hi] - t.y[lo]) * k;
    out.z = t.z[lo] + (t.z[hi] - t.z[lo]) * k;
    const a = sample(t, s - 0.08), b = sample(t, s + 0.08);
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    out.dx = dx / len;
    out.dz = dz / len;
    out.node = k < 0.5 ? t.node[lo] : t.node[hi];
    return out;
}
function sample(t, s) {
    if (t.loop) s = (s % t.length + t.length) % t.length;
    else s = Math.max(0, Math.min(t.length, s));
    let lo = 0, hi = t.s.length - 1;
    while(hi - lo > 1){
        const mid = lo + hi >> 1;
        if (t.s[mid] <= s) lo = mid;
        else hi = mid;
    }
    const k = Math.max(0, Math.min(1, (s - t.s[lo]) / (t.s[hi] - t.s[lo] || 1)));
    return [
        t.x[lo] + (t.x[hi] - t.x[lo]) * k,
        t.z[lo] + (t.z[hi] - t.z[lo]) * k
    ];
}
export function nearestOnTrack(t, x, z) {
    let best = 0, bestD = Infinity;
    for(let i = 0; i < t.x.length; i++){
        const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2;
        if (d < bestD) {
            bestD = d;
            best = t.s[i];
        }
    }
    return best;
}
export function outdoorRoute(nav, router, from, to) {
    const r = router.find(from, to);
    return r && outdoors(nav, r) ? r : null;
}
