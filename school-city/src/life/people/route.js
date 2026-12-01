import { keyX, keyZ } from '../../core/grid.js';
import { NAV } from '../../style/people.js';
const CACHE_MAX = 600;
export function createRouter(nav) {
    const n = nav.nodes.length;
    const g = new Float64Array(n);
    const via = new Int32Array(n);
    const opened = new Uint32Array(n);
    const closed = new Uint32Array(n);
    const xs = new Int16Array(n), zs = new Int16Array(n);
    const cost = new Float32Array(n);
    for(let i = 0; i < n; i++){
        xs[i] = keyX(nav.nodes[i].cell);
        zs[i] = keyZ(nav.nodes[i].cell);
        cost[i] = nav.nodes[i].cost;
    }
    let stamp = 0;
    const heap = [];
    const cache = new Map();
    const stats = {
        searches: 0,
        hits: 0,
        expanded: 0
    };
    const keys = [];
    const push = (node, k)=>{
        let i = heap.length;
        heap.push(node);
        keys.push(k);
        while(i > 0){
            const p = i - 1 >> 1;
            if (keys[p] <= k) break;
            heap[i] = heap[p];
            keys[i] = keys[p];
            i = p;
        }
        heap[i] = node;
        keys[i] = k;
    };
    const pop = ()=>{
        const top = heap[0];
        const last = heap.pop();
        const lastKey = keys.pop();
        const size = heap.length;
        if (size > 0) {
            let i = 0;
            for(;;){
                let c = i * 2 + 1;
                if (c >= size) break;
                if (c + 1 < size && keys[c + 1] < keys[c]) c++;
                if (keys[c] >= lastKey) break;
                heap[i] = heap[c];
                keys[i] = keys[c];
                i = c;
            }
            heap[i] = last;
            keys[i] = lastKey;
        }
        return top;
    };
    const search = (from, to, free)=>{
        stats.searches++;
        if (++stamp === 0xffffffff) {
            opened.fill(0);
            closed.fill(0);
            stamp = 1;
        }
        heap.length = 0;
        keys.length = 0;
        const tx = xs[to], tz = zs[to];
        const h = (i)=>Math.abs(xs[i] - tx) + Math.abs(zs[i] - tz);
        g[from] = 0;
        via[from] = -1;
        opened[from] = stamp;
        push(from, h(from));
        while(heap.length > 0){
            const cur = pop();
            if (closed[cur] === stamp) continue;
            closed[cur] = stamp;
            stats.expanded++;
            if (cur === to) break;
            for(let k = nav.linkStart[cur]; k < nav.linkStart[cur + 1]; k++){
                const li = nav.linkOf[k];
                const link = nav.links[li];
                const next = link.a === cur ? link.b : link.a;
                if (closed[next] === stamp) continue;
                let step = link.cost + (cost[cur] + cost[next]) * 0.5;
                if (link.via === 'interior' && !free.includes(link.structure)) step += NAV.through;
                const score = g[cur] + step;
                if (opened[next] === stamp && score >= g[next]) continue;
                opened[next] = stamp;
                g[next] = score;
                via[next] = li;
                push(next, score + h(next));
            }
        }
        if (closed[to] !== stamp) return null;
        const nodes = [
            to
        ];
        const links = [];
        for(let cur = to; via[cur] !== -1;){
            const li = via[cur];
            const link = nav.links[li];
            cur = link.a === cur ? link.b : link.a;
            links.push(li);
            nodes.push(cur);
        }
        nodes.reverse();
        links.reverse();
        return {
            nodes,
            links,
            cost: g[to]
        };
    };
    return {
        nav,
        stats,
        setExtra (node, extra) {
            if (node < 0 || node >= n) return;
            const want = nav.nodes[node].cost + extra;
            if (cost[node] === want) return;
            cost[node] = want;
            cache.clear();
        },
        find (from, to, free = []) {
            if (from < 0 || to < 0 || from >= n || to >= n) return null;
            if (from === to) return {
                nodes: [
                    from
                ],
                links: [],
                cost: 0
            };
            if (nav.part[from] !== nav.part[to]) return null;
            const id = `${from}>${to}>${free.length === 0 ? '' : [
                ...free
            ].sort((a, b)=>a - b).join(',')}`;
            const hit = cache.get(id);
            if (hit !== undefined) {
                stats.hits++;
                return hit;
            }
            const route = search(from, to, free);
            if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
            cache.set(id, route);
            return route;
        }
    };
}
