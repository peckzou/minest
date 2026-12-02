import { columnIndex, inColumnBounds, SIZE_X, SIZE_Z } from '../core/grid.js';
import { rand } from '../core/rand.js';
export const N = SIZE_X * SIZE_Z;
export const D4 = [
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
];
function smooth(t) {
    return t * t * (3 - 2 * t);
}
export function valueNoise(seed, layer, x, z, size) {
    const fx = x / size;
    const fz = z / size;
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = smooth(fx - ix);
    const tz = smooth(fz - iz);
    const v = (a, b)=>rand(seed, layer, a, b);
    const top = v(ix, iz) + (v(ix + 1, iz) - v(ix, iz)) * tx;
    const bot = v(ix, iz + 1) + (v(ix + 1, iz + 1) - v(ix, iz + 1)) * tx;
    return top + (bot - top) * tz;
}
export function fbm(seed, layer, x, z, size) {
    return (valueNoise(seed, layer + '1', x, z, size) * 2 + valueNoise(seed, layer + '2', x, z, size / 2)) / 3;
}
export function hAt(h, x, z) {
    return inColumnBounds(x, z) ? h[columnIndex(x, z)] : 0;
}
export function components(inSet) {
    const label = new Int32Array(N).fill(-1);
    const sizes = [];
    const stack = [];
    for(let start = 0; start < N; start++){
        if (label[start] !== -1 || !inSet(start)) continue;
        const id = sizes.length;
        let size = 0;
        label[start] = id;
        stack.push(start);
        while(stack.length){
            const i = stack.pop();
            size++;
            const x = i % SIZE_X;
            const z = i / SIZE_X | 0;
            for (const [dx, dz] of D4){
                const nx = x + dx;
                const nz = z + dz;
                if (!inColumnBounds(nx, nz)) continue;
                const j = columnIndex(nx, nz);
                if (label[j] === -1 && inSet(j)) {
                    label[j] = id;
                    stack.push(j);
                }
            }
        }
        sizes.push(size);
    }
    return {
        label,
        sizes
    };
}
export function distanceFrom(source) {
    const dist = new Int32Array(N).fill(-1);
    const queue = [];
    for(let i = 0; i < N; i++){
        if (source(i)) {
            dist[i] = 0;
            queue.push(i);
        }
    }
    for(let q = 0; q < queue.length; q++){
        const i = queue[q];
        const x = i % SIZE_X;
        const z = i / SIZE_X | 0;
        for (const [dx, dz] of D4){
            const nx = x + dx;
            const nz = z + dz;
            if (!inColumnBounds(nx, nz)) continue;
            const j = columnIndex(nx, nz);
            if (dist[j] === -1) {
                dist[j] = dist[i] + 1;
                queue.push(j);
            }
        }
    }
    return dist;
}
export function coastDistance(h) {
    return distanceFrom((i)=>h[i] === 0);
}
