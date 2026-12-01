import { above, below, columnIndex, E, key, keyX, keyY, keyZ, N, neighbor, NO_CELL, S, W } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { solid } from '../../resolve/facts/lib.js';
import { MONUMENTS } from '../../style/monuments.js';
const LOW = {
    x: W,
    z: N
};
const HIGH = {
    x: E,
    z: S
};
export const archRuns = defineFact('archRuns', (f)=>{
    const runs = [];
    const byStructure = new Map();
    const byCell = new Map();
    const ids = [
        ...f.structures.keys()
    ].sort((a, b)=>a - b);
    for (const id of ids){
        const s = f.structures.get(id);
        if (s.kind !== 'arch') continue;
        const mine = new Set(s.cells);
        const has = (c)=>c !== NO_CELL && mine.has(c);
        const runLength = (cell, axis)=>{
            let n = 1;
            for(let c = neighbor(cell, LOW[axis]); has(c); c = neighbor(c, LOW[axis]))n++;
            for(let c = neighbor(cell, HIGH[axis]); has(c); c = neighbor(c, HIGH[axis]))n++;
            return n;
        };
        const axis = new Map();
        const alone = [];
        for (const cell of s.cells){
            const lx = runLength(cell, 'x'), lz = runLength(cell, 'z');
            if (lx >= 2 || lz >= 2) axis.set(cell, lx >= lz ? 'x' : 'z');
            else alone.push(cell);
        }
        const bearing = (c)=>c !== NO_CELL && (solid(f, c) || f.kinds.get(c) === 'wall');
        const floorOn = (c)=>c !== NO_CELL && f.world.floors.has(c);
        for (const cell of alone){
            const under = below(cell), over = above(cell);
            const inherited = (has(under) ? axis.get(under) : undefined) ?? (has(over) ? axis.get(over) : undefined);
            if (inherited) axis.set(cell, inherited);
            else if (bearing(neighbor(cell, W)) && bearing(neighbor(cell, E))) axis.set(cell, 'x');
            else if (bearing(neighbor(cell, N)) && bearing(neighbor(cell, S))) axis.set(cell, 'z');
            else if (floorOn(cell) && (floorOn(neighbor(cell, N)) || floorOn(neighbor(cell, S)))) axis.set(cell, 'x');
            else if (floorOn(cell) && (floorOn(neighbor(cell, W)) || floorOn(neighbor(cell, E)))) axis.set(cell, 'z');
            else if (bearing(neighbor(cell, W)) || bearing(neighbor(cell, E))) axis.set(cell, 'x');
            else if (bearing(neighbor(cell, N)) || bearing(neighbor(cell, S))) axis.set(cell, 'z');
            else axis.set(cell, 'x');
        }
        const seen = new Set();
        for (const start of s.cells){
            if (seen.has(start)) continue;
            const ax = axis.get(start);
            let first = start;
            for(let c = neighbor(first, LOW[ax]); has(c) && axis.get(c) === ax; c = neighbor(c, LOW[ax]))first = c;
            const cells = [];
            for(let c = first; has(c) && axis.get(c) === ax; c = neighbor(c, HIGH[ax])){
                cells.push(c);
                seen.add(c);
            }
            const run = shapeRun(f, id, ax, cells, (c)=>has(c) && axis.get(c) !== ax);
            runs.push(run);
            let list = byStructure.get(id);
            if (!list) byStructure.set(id, list = []);
            list.push(run);
            cells.forEach((cell, index)=>byCell.set(cell, {
                    cell,
                    axis: ax,
                    run,
                    index,
                    standing: run.standing[index]
                }));
        }
    }
    return {
        runs,
        byStructure,
        at: (cell)=>byCell.get(cell)
    };
});
function dropUnder(f, cell) {
    const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
    for(let yy = y - 1; yy >= 0; yy--)if (solid(f, key(x, yy, z))) return {
        depth: y - yy - 1,
        water: false
    };
    return {
        depth: y,
        water: f.terrain.height[columnIndex(x, z)] === 0
    };
}
function shapeRun(f, structure, axis, cells, crossing) {
    const n = cells.length;
    const standing = cells.map((c)=>{
        const under = below(c);
        return under !== NO_CELL && solid(f, under);
    });
    const leg = MONUMENTS.archLeg, ph = MONUMENTS.pierHalf;
    const maxArch = Math.max(1, MONUMENTS.archMax), hang = Math.max(1, Math.round(MONUMENTS.hangMax));
    const openings = [];
    const piers = [];
    const stretches = [];
    const sides = axis === 'x' ? [
        N,
        S
    ] : [
        W,
        E
    ];
    for(let i = 0; i < n; i++){
        if (standing[i]) {
            openings.push({
                lo: i + leg,
                hi: i + 1 - leg,
                overWater: false,
                fromWall: false,
                toWall: false
            });
            continue;
        }
        let j = i;
        while(j + 1 < n && !standing[j + 1])j++;
        const beyondLo = i > 0 ? cells[i - 1] : neighbor(cells[0], LOW[axis]);
        const beyondHi = j < n - 1 ? cells[j + 1] : neighbor(cells[n - 1], HIGH[axis]);
        const anchoredLo = beyondLo !== NO_CELL && solid(f, beyondLo);
        const anchoredHi = beyondHi !== NO_CELL && solid(f, beyondHi);
        const drops = [];
        for(let k = i; k <= j; k++)drops.push(dropUnder(f, cells[k]));
        const allLevelZero = keyY(cells[i]) === 0;
        stretches.push({
            from: i,
            to: j,
            anchoredLo,
            anchoredHi,
            overWater: drops.some((d)=>d.water)
        });
        const springers = [];
        if (anchoredLo) springers.push({
            at: i,
            pier: false
        });
        if (anchoredHi) springers.push({
            at: j + 1,
            pier: false
        });
        const addPier = (at)=>{
            if (springers.some((sp)=>Math.abs(sp.at - at) < 0.75)) return;
            springers.push({
                at,
                pier: true
            });
        };
        for(let k = i; k <= j; k++){
            if (sides.some((d)=>crossing(neighbor(cells[k], d)))) addPier(k + 0.5);
        }
        const heldLo = anchoredLo || springers.some((sp)=>sp.pier && sp.at < i + 1);
        const heldHi = anchoredHi || springers.some((sp)=>sp.pier && sp.at > j);
        if (heldLo && !heldHi) for(let k = i + hang; k <= j; k++)addPier(k + 0.5);
        else if (heldHi && !heldLo) for(let k = j - hang; k >= i; k--)addPier(k + 0.5);
        else if (!heldLo && !heldHi) {
            addPier(i + 0.5);
            addPier(j + 0.5);
        }
        springers.sort((a, b)=>a.at - b.at);
        for(let k = 0; k + 1 < springers.length; k++){
            const a = springers[k], b = springers[k + 1];
            const parts = Math.ceil((b.at - a.at - 1e-6) / maxArch);
            if (parts <= 1) continue;
            const extra = [];
            for(let p = 1; p < parts; p++){
                const at = Math.round((a.at + (b.at - a.at) * p / parts) * 2) / 2;
                if (at - a.at >= 1 && b.at - at >= 1 && !extra.some((e)=>e.at === at)) extra.push({
                    at,
                    pier: true
                });
            }
            springers.splice(k + 1, 0, ...extra);
            k += extra.length;
        }
        for (const sp of springers){
            if (!sp.pier) continue;
            if (Number.isInteger(sp.at)) {
                const lo = dropUnder(f, cells[sp.at - 1]), hi = dropUnder(f, cells[sp.at]);
                piers.push({
                    at: sp.at,
                    cell: cells[sp.at - 1],
                    side: HIGH[axis],
                    depth: Math.min(lo.depth, hi.depth),
                    water: lo.water && hi.water
                });
            } else {
                const k = Math.floor(sp.at);
                const d = drops[k - i];
                piers.push({
                    at: sp.at,
                    cell: cells[k],
                    depth: d.depth,
                    water: d.water
                });
            }
        }
        const face = (sp, toward)=>sp.at + (sp.pier ? toward * ph : 0);
        const water = allLevelZero && drops.every((d)=>d.water);
        for(let k = 0; k + 1 < springers.length; k++){
            const a = springers[k], b = springers[k + 1];
            openings.push({
                lo: face(a, 1),
                hi: face(b, -1),
                overWater: water,
                fromWall: !a.pier,
                toWall: !b.pier
            });
        }
        const firstSp = springers[0], lastSp = springers[springers.length - 1];
        if (firstSp && !anchoredLo) {
            const hi = face(firstSp, -1);
            if (hi - i > 1e-6) openings.push({
                lo: i - (hi - i),
                hi,
                half: 'lo',
                overWater: water,
                fromWall: false,
                toWall: !firstSp.pier
            });
        }
        if (lastSp && !anchoredHi) {
            const lo = face(lastSp, 1);
            if (j + 1 - lo > 1e-6) openings.push({
                lo,
                hi: j + 1 + (j + 1 - lo),
                half: 'hi',
                overWater: water,
                fromWall: !lastSp.pier,
                toWall: false
            });
        }
        i = j;
    }
    openings.sort((a, b)=>a.lo - b.lo);
    return {
        structure,
        axis,
        cells,
        standing,
        stretches,
        openings,
        piers
    };
}
export function hangingRun(plan, runs) {
    if (runs.length !== 1) return null;
    const run = runs[0];
    const n = run.cells.length;
    const st = run.stretches[0];
    if (run.stretches.length !== 1 || !st || st.from !== 0 || st.to !== n - 1 || st.anchoredLo === st.anchoredHi) return null;
    if (run.cells.some((c)=>plan.kinds.has(above(c)))) return null;
    const low = run.axis === 'x' ? 3 : 0, high = run.axis === 'x' ? 1 : 2;
    const anchor = st.anchoredLo ? neighbor(run.cells[0], low) : neighbor(run.cells[n - 1], high);
    if (anchor === NO_CELL) return null;
    return {
        anchor,
        outer: st.anchoredLo ? run.cells[n - 1] : run.cells[0]
    };
}
