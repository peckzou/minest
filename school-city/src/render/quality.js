export function qualityLevels(devicePixelRatio) {
    const start = Math.max(1, Math.min(3, devicePixelRatio || 1));
    if (start < 1.5) {
        return [
            {
                pixelRatio: start,
                superSample: 2,
                halfInk: false
            },
            {
                pixelRatio: start,
                superSample: 1.5,
                halfInk: false
            },
            {
                pixelRatio: start,
                superSample: 1,
                halfInk: false
            },
            {
                pixelRatio: start,
                superSample: 1,
                halfInk: true
            },
            {
                pixelRatio: start * 0.75,
                superSample: 1,
                halfInk: false,
                rough: true
            },
            {
                pixelRatio: start * 0.5,
                superSample: 1,
                halfInk: false,
                rough: true
            }
        ];
    }
    const out = [
        {
            pixelRatio: start,
            superSample: 1,
            halfInk: false
        }
    ];
    for (const r of [
        2.5,
        2
    ])if (r < start - 0.25) out.push({
        pixelRatio: r,
        superSample: 1,
        halfInk: false
    });
    const low = Math.min(start, 2);
    out.push({
        pixelRatio: low,
        superSample: 1,
        halfInk: true
    });
    if (low > 1.5) out.push({
        pixelRatio: 1.5,
        superSample: 1,
        halfInk: true
    });
    for (const r of [
        1,
        0.7
    ])out.push({
        pixelRatio: r,
        superSample: 1,
        halfInk: false,
        rough: true
    });
    return out;
}
export const START_PIXELS = 10_000_000;
export function startLevel(levels, width, height) {
    const first = levels[0], next = levels[1];
    if (!first || !next || first.superSample <= 1 || next.superSample >= first.superSample) return 0;
    const side = first.pixelRatio * first.superSample;
    return width * side * height * side > START_PIXELS ? 1 : 0;
}
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software/i;
const WEAK = /intel.*\bu?hd graphics|intel.*\bgma\b|mali-(4|t|g31|g5[127]\b|g68)|adreno[^0-9]*([2-5]\d\d|6[01]\d)\b|powervr|videocore|radeon.*\br[2-5]\b/i;
export function deviceLevel(levels, device) {
    if (SOFTWARE.test(device.gpu)) return levels.length - 1;
    if (!WEAK.test(device.gpu) && !(device.memory !== undefined && device.memory <= 2)) return 0;
    const at = levels.findIndex((q)=>q.superSample === 1 && q.pixelRatio <= 2);
    return Math.max(0, at);
}
export const GOVERNOR = {
    window: 2000,
    settle: 1500,
    pause: 250,
    slowMedian: 21,
    slowShare: 0.1,
    longFrame: 34,
    longRatio: 1.6,
    verySlow: 30,
    crawl: 50,
    stall: 100,
    roughAt: 36,
    worth: 0.85,
    worthLong: 0.5,
    ownPace: 1.2,
    fewest: 5,
    busySlow: 60,
    fastMedian: 17.5,
    fastP90: 20,
    fastShare: 0.08,
    trial: 12_000,
    slowWindows: 2,
    fastWindows: 5,
    backoff: 30_000,
    waitForMotion: 3000
};
export function createGovernor(levels, start = 0, rough = ()=>false) {
    let level = Math.max(0, Math.min(levels - 1, start));
    let clock = 0;
    let quietUntil = GOVERNOR.settle;
    let gaps = [];
    let busyGaps = [];
    let windowStart = 0;
    let slowRun = 0, fastRun = 0;
    let trial = null;
    let noUpUntil = 0;
    let nextBackoff = GOVERNOR.backoff;
    let rose = false;
    let pending = null;
    let attempt = null;
    let own = null;
    let before = null;
    let untested = start > 0;
    const medianOf = (xs)=>[
            ...xs
        ].sort((a, b)=>a - b)[xs.length >> 1] ?? 0;
    const judge = ()=>{
        const ok = {
            verdict: 'ok',
            median: 0,
            long: 0
        };
        if (gaps.length < GOVERNOR.fewest) {
            const median = medianOf(busyGaps);
            return busyGaps.length >= GOVERNOR.fewest && median > GOVERNOR.busySlow ? {
                verdict: 'slow',
                median,
                long: 0
            } : ok;
        }
        const pauses = gaps.filter((g)=>g > GOVERNOR.pause).length;
        const s = (pauses * 2 >= gaps.length ? [
            ...gaps
        ] : gaps.filter((g)=>g <= GOVERNOR.pause)).sort((a, b)=>a - b);
        if (s.length < GOVERNOR.fewest) return ok;
        const median = s[s.length >> 1];
        const p90 = s[Math.floor(s.length * 0.9)];
        if (own && median <= own.median * GOVERNOR.ownPace) {
            const long = s.filter((g)=>g > own.median * GOVERNOR.longRatio).length / s.length;
            if (long <= Math.max(GOVERNOR.slowShare, own.long * 1.5)) return {
                verdict: 'fast',
                median,
                long
            };
        }
        const longAt = Math.min(GOVERNOR.longFrame, median * GOVERNOR.longRatio);
        const long = s.filter((g)=>g > longAt).length / s.length;
        if (median > GOVERNOR.slowMedian || long >= GOVERNOR.slowShare) return {
            verdict: 'slow',
            median,
            long
        };
        return {
            verdict: median <= GOVERNOR.fastMedian && p90 <= GOVERNOR.fastP90 && long <= GOVERNOR.fastShare ? 'fast' : 'ok',
            median,
            long
        };
    };
    const below = (median)=>{
        let to = median > GOVERNOR.stall ? levels - 1 : Math.min(levels - 1, level + (median > GOVERNOR.crawl ? 2 : 1));
        if (median <= GOVERNOR.roughAt) while(to > level && rough(to))to--;
        return to;
    };
    const helped = (v)=>{
        if (!attempt) return true;
        if (attempt.median > GOVERNOR.slowMedian) return v.median <= attempt.median * GOVERNOR.worth;
        return v.median <= attempt.median * 1.1 && v.long <= attempt.long * GOVERNOR.worthLong;
    };
    return {
        get level () {
            return level;
        },
        frame (gapMs, moving, busy = false, work = 0) {
            clock += Math.min(gapMs, GOVERNOR.window / 2);
            if (pending) {
                if (moving || pending.now || clock - pending.since >= GOVERNOR.waitForMotion) {
                    const { to, up } = pending;
                    if (up) trial = {
                        from: level,
                        until: clock + GOVERNOR.settle + GOVERNOR.trial
                    };
                    rose = up;
                    pending = null;
                    level = to;
                    quietUntil = clock + GOVERNOR.settle;
                    gaps = [];
                    busyGaps = [];
                    windowStart = clock;
                    return to;
                }
                return null;
            }
            if (clock < quietUntil) {
                windowStart = clock;
                return null;
            }
            if (busy) busyGaps.push(Math.max(0, gapMs - work));
            else gaps.push(gapMs);
            if (clock - windowStart < GOVERNOR.window || gaps.length + busyGaps.length < GOVERNOR.fewest) return null;
            const v = judge();
            const { verdict, median } = v;
            const verySlow = verdict === 'slow' && median > GOVERNOR.verySlow;
            gaps = [];
            busyGaps = [];
            windowStart = clock;
            if (verdict === 'slow') {
                fastRun = 0;
                slowRun++;
                if (trial && clock <= trial.until) {
                    if (rough(trial.from) && median <= GOVERNOR.roughAt) {
                        trial = null;
                        return null;
                    }
                    pending = {
                        to: trial.from,
                        since: clock,
                        up: false
                    };
                    trial = null;
                    own = null;
                    noUpUntil = clock + nextBackoff;
                    nextBackoff *= 2;
                    slowRun = 0;
                    return null;
                }
                const to = below(median);
                const sure = median > GOVERNOR.crawl ? slowRun >= 2 : slowRun >= GOVERNOR.slowWindows || verySlow;
                if (!sure) return null;
                if (to > level) {
                    untested = false;
                    attempt ??= {
                        from: level,
                        median,
                        long: v.long
                    };
                    pending = {
                        to,
                        since: clock,
                        up: false,
                        now: median > GOVERNOR.crawl
                    };
                    slowRun = 0;
                    if (rose) {
                        noUpUntil = clock + nextBackoff;
                        nextBackoff *= 2;
                    }
                } else if (attempt) {
                    if (!helped(v)) {
                        own = {
                            median: Math.max(median, attempt.median),
                            long: Math.max(v.long, attempt.long)
                        };
                        if (attempt.from < level) pending = {
                            to: attempt.from,
                            since: clock,
                            up: true
                        };
                    }
                    attempt = null;
                    slowRun = 0;
                } else if (untested) {
                    untested = false;
                    own = {
                        median,
                        long: v.long
                    };
                    slowRun = 0;
                }
                return null;
            }
            if (own && median > 0 && median < own.median * 0.7) own = null;
            if (attempt && verdict !== 'ok') {
                if (median > 0 && level > attempt.from && attempt.median > GOVERNOR.crawl) before = attempt.from;
                attempt = null;
            }
            slowRun = 0;
            if (trial && clock > trial.until) trial = null;
            if (verdict === 'fast') {
                fastRun++;
                if (fastRun >= GOVERNOR.fastWindows && level > 0 && clock >= noUpUntil) {
                    pending = {
                        to: before !== null && before < level ? before : level - 1,
                        since: clock,
                        up: true
                    };
                    before = null;
                    fastRun = 0;
                }
            } else fastRun = 0;
            return null;
        }
    };
}
