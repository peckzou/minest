import { CELL_H, columnIndex, inColumnBounds, SIZE_X, SIZE_Z } from '../core/grid.js';
const RAISE_TIME = 0.34;
const DIG_TIME = 0.42;
const FLOW_DELAY = 0.045;
const MOST = 160;
export function raiseOffset(t) {
    if (t >= 1) return 0;
    if (t < 0.35) {
        const u = t / 0.35;
        return -0.5 + 0.72 * (1 - (1 - u) * (1 - u));
    }
    const u = (t - 0.35) / 0.65;
    return 0.22 * Math.cos(u * Math.PI * 1.5) * (1 - u);
}
export function digOffset(t) {
    if (t <= 0) return 0;
    if (t >= 1) return -1;
    return -(t * t * (3 - 2 * t));
}
export function createGroundMotion(pool, slots, build) {
    let motions = [];
    let n = 0;
    let lastNow = -Infinity;
    let last = [];
    const m = new Float32Array(16);
    const stop = (mo)=>{
        pool.remove(mo.key);
        slots.release(mo.slot);
    };
    const clear = ()=>{
        for (const mo of motions)stop(mo);
        motions = [];
    };
    const pose = (mo, now)=>{
        const t = Math.max(0, (now - mo.start) / mo.time);
        const off = mo.dy > 0 ? raiseOffset(Math.min(1, t)) : digOffset(Math.min(1, t));
        m.fill(0);
        m[0] = m[5] = m[10] = m[15] = 1;
        m[13] = off * CELL_H;
        slots.setMatrix(mo.slot, m);
        return t < 1;
    };
    const add = (cols, plan, dy, start)=>{
        const mesh = build(cols, plan);
        if (mesh.position.length === 0) return;
        const slot = slots.alloc(true);
        const mo = {
            key: `ground:${n++}`,
            slot,
            dy,
            start,
            time: dy > 0 ? RAISE_TIME : DIG_TIME
        };
        pose(mo, start);
        pool.put(mo.key, 0, mesh, slot);
        motions.push(mo);
    };
    return {
        changed (prev, next, now) {
            last = [];
            if (!prev || prev.terrain === next.terrain) return;
            if (now < lastNow) return;
            const a = prev.terrain.height, b = next.terrain.height;
            const up = [], down = [];
            for(let i = 0; i < a.length; i++){
                if (a[i] === b[i]) continue;
                (b[i] > a[i] ? up : down).push(i);
                if (up.length + down.length > MOST) {
                    last = [];
                    clear();
                    return;
                }
            }
            last = [
                ...up,
                ...down
            ];
            if (up.length) add(up, next, 1, now);
            if (!down.length) return;
            const dist = new Map();
            const queue = [];
            const dug = new Set(down);
            for (const i of down){
                const x = i % SIZE_X, z = i / SIZE_X | 0;
                for (const [dx, dz] of [
                    [
                        1,
                        0
                    ],
                    [
                        -1,
                        0
                    ],
                    [
                        0,
                        1
                    ],
                    [
                        0,
                        -1
                    ]
                ]){
                    if (!inColumnBounds(x + dx, z + dz)) continue;
                    const j = columnIndex(x + dx, z + dz);
                    if (!dug.has(j) && a[j] === 0 && b[i] === 0) {
                        dist.set(i, 0);
                        queue.push(i);
                        break;
                    }
                }
            }
            for(let k = 0; k < queue.length; k++){
                const i = queue[k];
                const x = i % SIZE_X, z = i / SIZE_X | 0;
                for (const [dx, dz] of [
                    [
                        1,
                        0
                    ],
                    [
                        -1,
                        0
                    ],
                    [
                        0,
                        1
                    ],
                    [
                        0,
                        -1
                    ]
                ]){
                    if (x + dx < 0 || z + dz < 0 || x + dx >= SIZE_X || z + dz >= SIZE_Z) continue;
                    const j = columnIndex(x + dx, z + dz);
                    if (dug.has(j) && !dist.has(j)) {
                        dist.set(j, dist.get(i) + 1);
                        queue.push(j);
                    }
                }
            }
            const byDelay = new Map();
            for (const i of down){
                const d = dist.get(i) ?? 0;
                const list = byDelay.get(d);
                if (list) list.push(i);
                else byDelay.set(d, [
                    i
                ]);
            }
            for (const [d, cols] of byDelay)add(cols, prev, -1, now + d * FLOW_DELAY);
        },
        tick (now) {
            const back = now < lastNow;
            lastNow = now;
            if (back) clear();
            if (motions.length === 0) return;
            const keep = [];
            for (const mo of motions){
                if (pose(mo, now)) keep.push(mo);
                else stop(mo);
            }
            motions = keep;
        },
        get last () {
            return last;
        },
        clear
    };
}
