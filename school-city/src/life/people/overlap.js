export const BODY = 0.15;
export const BRIEF = 0.25;
export function solid(p) {
    if (!p.visible || p.mode === 'gone' || p.mode === 'hop' || p.mode === 'thrown' || p.fade < 1) return false;
    if (p.mode === 'walk' && p.walk && p.walk[p.at].kind !== 'move') return false;
    return true;
}
export function watchOverlaps(crowd) {
    const since = new Map();
    const w = {
        sustained: 0,
        touching: 0,
        examples: [],
        kinds: new Map(),
        check (dt) {
            const out = crowd.people.filter(solid);
            const now = new Set();
            for(let i = 0; i < out.length; i++){
                for(let j = i + 1; j < out.length; j++){
                    const a = out[i], b = out[j];
                    if (Math.abs(a.y - b.y) > 0.3) continue;
                    const d = Math.hypot(a.x - b.x, a.z - b.z);
                    if (d >= BODY) continue;
                    const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
                    now.add(k);
                    const t = (since.get(k) ?? 0) + dt;
                    since.set(k, t);
                    if (t > BRIEF && t - dt <= BRIEF) {
                        w.sustained++;
                        const dot = Math.sin(a.heading) * Math.sin(b.heading) + Math.cos(a.heading) * Math.cos(b.heading);
                        const kind = (a.mode === 'walk' && b.mode === 'walk' ? `walk/walk ${dot > 0.5 ? 'same' : dot < -0.5 ? 'opposite' : 'across'}` : [
                            a.mode,
                            b.mode
                        ].sort().join('/')) + (a.stuck < 0 || b.stuck < 0 ? ' (squeezing past)' : '');
                        w.kinds.set(kind, (w.kinds.get(kind) ?? 0) + 1);
                        if (w.examples.length < 400) w.examples.push(`${kind} ${d.toFixed(2)} apart at ${a.x.toFixed(2)},${a.z.toFixed(2)}: ${a.id} (${a.mode}), ${b.id} (${b.mode})`);
                    }
                }
            }
            if (now.size > 0) w.touching++;
            for (const k of [
                ...since.keys()
            ])if (!now.has(k)) since.delete(k);
        }
    };
    return w;
}
