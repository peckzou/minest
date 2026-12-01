import { columnIndex, inBounds, inColumnBounds, key, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../core/grid.js';
import { AUTO } from '../style/auto.js';
import { CLAIM } from './grower.js';
import { D4 } from './site.js';
const N = SIZE_X * SIZE_Z;
export function onNetwork(g, x, z) {
    if (!inColumnBounds(x, z)) return false;
    const f = g.world.floors.get(key(x, g.h(x, z), z));
    return f === 'path' || f === 'plaza';
}
export function canPave(g, x, z, allow, relaxed = false) {
    if (!inColumnBounds(x, z) || g.h(x, z) === 0) return false;
    const i = columnIndex(x, z);
    if (allow?.has(i) || onNetwork(g, x, z)) return true;
    if ((g.claim[i] & (relaxed ? CLAIM.keep : CLAIM.built | CLAIM.keep)) !== 0) return false;
    if (g.groundTaken(x, z)) return false;
    const f = g.world.floors.get(key(x, g.h(x, z), z));
    return f === undefined || f === 'path' || f === 'plaza';
}
class Heap {
    items = [];
    prio = [];
    get size() {
        return this.items.length;
    }
    push(item, p) {
        const a = this.items, q = this.prio;
        a.push(item);
        q.push(p);
        let i = a.length - 1;
        while(i > 0){
            const parent = i - 1 >> 1;
            if (q[parent] <= q[i]) break;
            [a[parent], a[i]] = [
                a[i],
                a[parent]
            ];
            [q[parent], q[i]] = [
                q[i],
                q[parent]
            ];
            i = parent;
        }
    }
    pop() {
        const a = this.items, q = this.prio;
        const top = a[0];
        const lastA = a.pop(), lastQ = q.pop();
        if (a.length > 0) {
            a[0] = lastA;
            q[0] = lastQ;
            let i = 0;
            for(;;){
                const l = i * 2 + 1, r = l + 1;
                let m = i;
                if (l < a.length && q[l] < q[m]) m = l;
                if (r < a.length && q[r] < q[m]) m = r;
                if (m === i) break;
                [a[m], a[i]] = [
                    a[i],
                    a[m]
                ];
                [q[m], q[i]] = [
                    q[i],
                    q[m]
                ];
                i = m;
            }
        }
        return top;
    }
}
export function route(g, from, opts = {}) {
    const [fx, fz] = from;
    if (!canPave(g, fx, fz, opts.allow, opts.relaxed)) return null;
    const arrived = (x, z)=>onNetwork(g, x, z) && (!opts.reached || opts.reached(x, z));
    if (arrived(fx, fz)) return [];
    const cost = new Float64Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1);
    const climbed = new Uint8Array(N);
    const climbable = (x, z)=>canPave(g, x, z) && !onNetwork(g, x, z);
    const heap = new Heap();
    const start = columnIndex(fx, fz);
    cost[start] = 0;
    heap.push(start, 0);
    const maxCost = opts.maxCost ?? 250;
    let goal = -1;
    while(heap.size){
        const i = heap.pop();
        const c = cost[i];
        if (c > maxCost) break;
        const x = i % SIZE_X, z = Math.floor(i / SIZE_X);
        if (i !== start && arrived(x, z)) {
            goal = i;
            break;
        }
        const here = g.h(x, z);
        for (const [dx, dz] of D4){
            const nx = x + dx, nz = z + dz;
            if (!canPave(g, nx, nz, opts.allow, opts.relaxed)) continue;
            const dh = Math.abs(g.h(nx, nz) - here);
            if (dh > 1) continue;
            const j = columnIndex(nx, nz);
            let step = 1;
            if (dh === 1) step += 1.5;
            if (onNetwork(g, nx, nz)) step = 0.3;
            else for (const [ax, az] of D4){
                if (ax === -dx && az === -dz || !onNetwork(g, nx + ax, nz + az)) continue;
                step += 0.6;
                break;
            }
            const next = c + step;
            if (next < cost[j]) {
                cost[j] = next;
                prev[j] = i;
                climbed[j] = 0;
                heap.push(j, next);
            }
        }
        for (const [dx, dz] of D4){
            for(let r = 2; r <= MAX_CLIMB; r++){
                const ex = x + (r + 1) * dx, ez = z + (r + 1) * dz;
                const end = g.h(ex, ez);
                const down = end === here - r;
                const up = end === here + r;
                if (!(down || up) || !canPave(g, ex, ez, opts.allow, opts.relaxed)) continue;
                const low = Math.min(here, end);
                let ok = true;
                for(let k = 1; k <= r && ok; k++)ok = g.h(x + k * dx, z + k * dz) === low && climbable(x + k * dx, z + k * dz);
                if (!ok) continue;
                const j = columnIndex(ex, ez);
                const next = c + 5 + 2 * r;
                if (next < cost[j]) {
                    cost[j] = next;
                    prev[j] = i;
                    climbed[j] = 1;
                    heap.push(j, next);
                }
            }
        }
        if (opts.cross !== false) {
            for (const [dx, dz] of D4){
                let k = 1;
                while(k <= MAX_DOCKWALK && crossable(g, x + dx * k, z + dz * k))k++;
                const n = k - 1;
                if (n < 1) continue;
                const ex = x + dx * k, ez = z + dz * k;
                if (g.h(ex, ez) !== here || !canPave(g, ex, ez, opts.allow, opts.relaxed)) continue;
                const kind = n <= AUTO.spanMax ? 2 : here === 1 ? 3 : 0;
                if (!kind) continue;
                const j = columnIndex(ex, ez);
                const next = c + 4 + n * (kind === 2 ? 1.5 : 2);
                if (next < cost[j]) {
                    cost[j] = next;
                    prev[j] = i;
                    climbed[j] = kind;
                    heap.push(j, next);
                }
            }
        }
    }
    if (goal < 0) return null;
    const chain = [];
    for(let i = goal; i !== -1; i = prev[i])chain.push(i);
    chain.reverse();
    const xz = (i)=>[
            i % SIZE_X,
            Math.floor(i / SIZE_X)
        ];
    for(let k = 0; k < chain.length; k++){
        if (k > 0 && climbed[chain[k]] === 1) buildClimb(g, xz(chain[k - 1]), xz(chain[k]));
        if (k > 0 && climbed[chain[k]] >= 2) buildCrossing(g, xz(chain[k - 1]), xz(chain[k]), climbed[chain[k]] === 3);
        if (k < chain.length - 1) pave(g, ...xz(chain[k]));
    }
    return chain.slice(0, -1).map(xz);
}
function buildClimb(g, a, b) {
    const [hi, lo] = g.h(a[0], a[1]) > g.h(b[0], b[1]) ? [
        a,
        b
    ] : [
        b,
        a
    ];
    const dx = Math.sign(lo[0] - hi[0]), dz = Math.sign(lo[1] - hi[1]);
    const y = g.h(lo[0], lo[1]);
    const r = g.h(hi[0], hi[1]) - y;
    const toHigh = D4.findIndex(([x, z])=>x === -dx && z === -dz);
    const cols = [];
    for(let k = 1; k <= r; k++)cols.push([
        hi[0] + k * dx,
        hi[1] + k * dz
    ]);
    const color = g.colorFor('marble', cols.map(([x, z])=>[
            x,
            y,
            z
        ]), 'landing');
    for(let k = 1; k <= r; k++){
        const [x, z] = cols[k - 1];
        for(let m = 0; m < r - k; m++)g.put('marble', x, y + m, z, color);
    }
    for(let k = r; k >= 1; k--){
        const [x, z] = cols[k - 1];
        g.put('stairs', x, y + r - k, z, 0, toHigh);
        g.mark(x, z, CLAIM.built);
    }
    pave(g, hi[0], hi[1]);
    pave(g, lo[0], lo[1]);
}
export function pave(g, x, z) {
    if (!inColumnBounds(x, z) || g.h(x, z) === 0) return false;
    const y = g.h(x, z);
    const f = g.world.floors.get(key(x, y, z));
    if (f === 'plaza' || f === 'path') {
        g.mark(x, z, CLAIM.street);
        return true;
    }
    if (f !== undefined) return false;
    if (!g.floor('path', x, z, y)) return false;
    g.mark(x, z, CLAIM.street);
    return true;
}
export function joinedStreets(g, roots) {
    const isStreet = (c)=>{
        const f = g.world.floors.get(c);
        return f === 'path' || f === 'plaza' || g.world.blocks.get(c)?.kind === 'stairs';
    };
    const onTerrain = (c)=>keyY(c) === g.h(keyX(c), keyZ(c));
    const seen = new Set();
    const queue = [];
    for (const r of roots){
        if (isStreet(r) && !seen.has(r)) {
            seen.add(r);
            queue.push(r);
        }
    }
    for(let q = 0; q < queue.length; q++){
        const c = queue[q];
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        for (const [dx, dz] of D4){
            for (const dy of [
                0,
                1,
                -1
            ]){
                if (!inBounds(x + dx, y + dy, z + dz)) continue;
                const n = key(x + dx, y + dy, z + dz);
                if (seen.has(n) || !isStreet(n)) continue;
                if (dy !== 0) {
                    const stairs = g.world.blocks.get(c)?.kind === 'stairs' || g.world.blocks.get(n)?.kind === 'stairs';
                    if (!stairs && !(onTerrain(c) && onTerrain(n))) continue;
                }
                seen.add(n);
                queue.push(n);
            }
        }
    }
    return seen;
}
const MAX_DOCKWALK = 12;
const MAX_CLIMB = 6;
function crossable(g, x, z) {
    if (!inColumnBounds(x, z) || g.h(x, z) !== 0 || g.world.blocks.has(key(x, 0, z))) return false;
    return !g.claimed(x, z, CLAIM.built | CLAIM.keep);
}
function buildCrossing(g, a, b, docks) {
    const dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]);
    const n = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) - 1;
    const top = g.h(a[0], a[1]);
    pave(g, a[0], a[1]);
    for(let k = 1; k <= n; k++){
        const x = a[0] + dx * k, z = a[1] + dz * k;
        if (docks) g.put('dock', x, 0, z, 0);
        else g.put('arch', x, top - 1, z, 0);
        g.mark(x, z, CLAIM.built);
    }
    for(let k = 1; k <= n; k++)g.floor('path', a[0] + dx * k, a[1] + dz * k, docks ? 1 : top);
    pave(g, b[0], b[1]);
}
