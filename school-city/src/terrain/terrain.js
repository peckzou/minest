import { columnIndex, inColumnBounds, key, SIZE_X, SIZE_Z } from '../core/grid.js';
import { rand, randInt, randRange } from '../core/rand.js';
import { MAT } from '../core/world.js';
import { ISLAND } from '../style/island.js';
import { coastDistance, components, D4, fbm, hAt, N } from './noise.js';
import { islandOf } from './land.js';
import { generateIsland2 } from './terrain2.js';
import { applyEdit, canApply, emptyWorld } from '../world/world.js';
export { MAT } from '../core/world.js';
export function checkTerrain(h) {
    let land = 0;
    let borderWater = Infinity;
    let beach = 0;
    let hill = 0;
    let cliffs = 0;
    let coves = 0;
    const flat = new Uint8Array(N);
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const here = hAt(h, x, z);
            if (here > 0) {
                land++;
                borderWater = Math.min(borderWater, x, z, SIZE_X - 1 - x, SIZE_Z - 1 - z);
                hill = Math.max(hill, here);
                let waterSide = false;
                for (const [dx, dz] of D4){
                    const n = hAt(h, x + dx, z + dz);
                    if (n === 0) waterSide = true;
                    if (Math.abs(n - here) >= 2 && n > 0 && (dx > 0 || dz > 0)) cliffs++;
                }
                if (here === 1 && waterSide) beach++;
                if ((here === 1 || here === 2) && x + 2 < SIZE_X && z + 2 < SIZE_Z) {
                    let same = true;
                    for(let dz = 0; dz < 3 && same; dz++)for(let dx = 0; dx < 3 && same; dx++)same = hAt(h, x + dx, z + dz) === here;
                    if (same) for(let dz = 0; dz < 3; dz++)for(let dx = 0; dx < 3; dx++)flat[columnIndex(x + dx, z + dz)] = 1;
                }
            } else {
                let landSides = 0;
                for (const [dx, dz] of D4)if (hAt(h, x + dx, z + dz) > 0) landSides++;
                if (landSides === 3) coves++;
            }
        }
    }
    let flatCount = 0;
    for(let i = 0; i < N; i++)flatCount += flat[i];
    const islands = components((i)=>h[i] > 0).sizes.length;
    const landFraction = land / N;
    const flatShare = land ? flatCount / land : 0;
    const problems = [];
    if (landFraction < 0.35 || landFraction > 0.5) problems.push(`land ${(landFraction * 100).toFixed(1)}% (35–50%)`);
    if (borderWater < 5) problems.push(`only ${borderWater} columns of water at the border`);
    if (islands !== 1) problems.push(`${islands} islands`);
    if (beach < 8) problems.push(`beach of ${beach} columns`);
    if (hill < 4) problems.push(`highest ground ${hill}`);
    if (cliffs < 1) problems.push('no cliff');
    if (coves < 1) problems.push('no cove');
    if (flatShare < 0.4) problems.push(`flat share ${(flatShare * 100).toFixed(1)}%`);
    return {
        landFraction,
        borderWater,
        islands,
        beach,
        hill,
        cliffs,
        coves,
        flatShare,
        problems
    };
}
function outline(s, scale) {
    const h = new Uint8Array(N);
    const cx = (SIZE_X - 1) / 2 + randRange(-1.5, 1.5, s, 'cx');
    const cz = (SIZE_Z - 1) / 2 + randRange(-1.5, 1.5, s, 'cz');
    const harmonics = [
        2,
        3,
        4,
        5
    ].map((k)=>({
            k,
            a: randRange(0.03, 0.16, s, 'amp', k) / Math.sqrt(k - 1),
            p: randRange(0, Math.PI * 2, s, 'phase', k)
        }));
    const m = ISLAND.border;
    for(let z = m; z < SIZE_Z - m; z++){
        for(let x = m; x < SIZE_X - m; x++){
            const dx = x - cx;
            const dz = z - cz;
            const theta = Math.atan2(dz, dx);
            let r = 1;
            for (const { k, a, p } of harmonics)r += a * Math.sin(k * theta + p);
            const d = Math.hypot(dx, dz) / (scale * r) + (fbm(s, 'coast', x, z, 5) - 0.5) * ISLAND.coastNoise;
            if (d < 1) h[columnIndex(x, z)] = 1;
        }
    }
    const land = components((i)=>h[i] > 0);
    let biggest = 0;
    for(let c = 1; c < land.sizes.length; c++)if (land.sizes[c] > land.sizes[biggest]) biggest = c;
    for(let i = 0; i < N; i++)if (h[i] > 0 && land.label[i] !== biggest) h[i] = 0;
    const water = components((i)=>h[i] === 0);
    const sea = water.label[0];
    for(let i = 0; i < N; i++)if (h[i] === 0 && water.label[i] !== sea) h[i] = 1;
    return h;
}
function landShare(h) {
    let n = 0;
    for(let i = 0; i < N; i++)if (h[i] > 0) n++;
    return n / N;
}
function sculpt(s, h) {
    const coast = coastDistance(h);
    const inland = [];
    let far = 0;
    for(let i = 0; i < N; i++)far = Math.max(far, coast[i]);
    for(let i = 0; i < N; i++)if (h[i] > 0 && coast[i] >= Math.min(far, ISLAND.hillInland)) inland.push(i);
    const centre = inland[Math.floor(rand(s, 'hill') * inland.length)];
    const hx = centre % SIZE_X;
    const hz = centre / SIZE_X | 0;
    const peak = randInt(4, 6, s, 'peak');
    const radius = randRange(ISLAND.hillRadius[0], ISLAND.hillRadius[1], s, 'hillRadius');
    const steepDir = randRange(0, Math.PI * 2, s, 'steep');
    const raised = new Uint8Array(N);
    for(let i = 0; i < N; i++){
        if (h[i] === 0) continue;
        const x = i % SIZE_X;
        const z = i / SIZE_X | 0;
        let level = 1;
        if (coast[i] >= 3 && fbm(s, 'terrace', x, z, 9) > ISLAND.terraceAbove) level = 2;
        const dx = x - hx;
        const dz = z - hz;
        const d = Math.hypot(dx, dz) * (1 + (fbm(s, 'hillEdge', x, z, 4) - 0.5) * 0.5);
        const steep = 1 + ISLAND.cliffSteepness * Math.max(0, Math.cos(Math.atan2(dz, dx) - steepDir));
        const e = peak * (1 - d * steep / radius);
        level = Math.max(level, Math.round(e));
        level = Math.min(level, coast[i] + 1, 6);
        raised[i] = Math.max(1, level);
    }
    for(let pass = 0; pass < 2; pass++){
        for(let i = 0; i < N; i++){
            if (raised[i] === 0) continue;
            const x = i % SIZE_X;
            const z = i / SIZE_X | 0;
            let lo = 9;
            let hi = 0;
            for (const [dx, dz] of D4){
                const n = hAt(raised, x + dx, z + dz);
                if (n === 0) {
                    lo = 0;
                    continue;
                }
                lo = Math.min(lo, n);
                hi = Math.max(hi, n);
            }
            if (lo > 0 && raised[i] > hi) raised[i] = hi;
            else if (lo > 0 && raised[i] < lo) raised[i] = lo;
        }
    }
    h.set(raised);
}
function carveCove(s, h) {
    if (checkTerrain(h).coves > 0) return;
    const options = [];
    for(let z = 1; z < SIZE_Z - 1; z++){
        for(let x = 1; x < SIZE_X - 1; x++){
            if (hAt(h, x, z) !== 1) continue;
            let water = 0;
            let waterDir = -1;
            for(let d = 0; d < 4; d++){
                if (hAt(h, x + D4[d][0], z + D4[d][1]) === 0) {
                    water++;
                    waterDir = d;
                }
            }
            if (water !== 1) continue;
            const [wx, wz] = D4[waterDir];
            const sideA = hAt(h, x + wz, z + wx) > 0 && hAt(h, x + wz - wx, z + wx - wz) > 0;
            const sideB = hAt(h, x - wz, z - wx) > 0 && hAt(h, x - wz - wx, z - wx - wz) > 0;
            if (sideA && sideB) options.push(columnIndex(x, z));
        }
    }
    if (!options.length) return;
    h[options[Math.floor(rand(s, 'cove') * options.length)]] = 0;
}
function roll(s) {
    let scale = randRange(15.5, 17.5, s, 'scale');
    let h = outline(s, scale);
    for(let i = 0; i < 3; i++){
        const share = landShare(h);
        if (share >= 0.37 && share <= 0.48) break;
        scale *= Math.sqrt(0.425 / Math.max(share, 0.01));
        h = outline(s, scale);
    }
    sculpt(s, h);
    carveCove(s, h);
    return h;
}
export const NEW_ISLAND_GEN = 2;
export function terrainGenOf(w) {
    return w.terrainGen === 2 ? 2 : 1;
}
export function terrainOf(w) {
    const gen = terrainGenOf(w);
    let base = generated.find((g)=>g.seed === w.seed && g.gen === gen)?.terrain;
    if (!base) {
        base = generateTerrain(w.seed, gen);
        generated.unshift({
            seed: w.seed,
            gen,
            terrain: base
        });
        generated.length = Math.min(generated.length, 4);
    }
    return islandOf(w, base);
}
const generated = [];
export function generateTerrain(seed, gen = 1) {
    if (gen === 2) return generateIsland2(seed, generateTerrain1).terrain;
    return generateTerrain1(seed);
}
function generateTerrain1(seed) {
    let fallback = null;
    for(let attempt = 0; attempt < ISLAND.attempts; attempt++){
        const h = roll(attempt === 0 ? seed : rand(seed, 'reroll', attempt) * 4294967296);
        if (checkTerrain(h).problems.length === 0) return terrainFromHeights(seed, h);
        fallback ??= h;
    }
    return terrainFromHeights(seed, fallback);
}
export function terrainFromHeights(seed, height) {
    if (height.length !== SIZE_X * SIZE_Z) throw new Error('terrainFromHeights: height must have SIZE_X × SIZE_Z entries');
    const material = new Uint8Array(SIZE_X * SIZE_Z);
    const h = (x, z)=>inColumnBounds(x, z) ? height[columnIndex(x, z)] : 0;
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const here = h(x, z);
            let mat = MAT.grass;
            if (here === 0) mat = MAT.water;
            else if (here === 1 && (h(x - 1, z) === 0 || h(x + 1, z) === 0 || h(x, z - 1) === 0 || h(x, z + 1) === 0)) mat = MAT.sand;
            material[columnIndex(x, z)] = mat;
        }
    }
    return {
        seed,
        height,
        material
    };
}
export function initialWorld(seed, t, gen = 1) {
    let w = emptyWorld(seed, gen);
    const want = randInt(ISLAND.trees[0], ISLAND.trees[1], seed, 'trees');
    const grass = [];
    for(let i = 0; i < N; i++)if (t.height[i] > 0 && t.material[i] === MAT.grass) grass.push(i);
    if (!grass.length) return w;
    const clumps = randInt(2, 4, seed, 'clumps');
    const centres = Array.from({
        length: clumps
    }, (_, c)=>grass[Math.floor(rand(seed, 'clump', c) * grass.length)]);
    if (gen === 2) {
        const banks = grass.filter((i)=>D4.some(([dx, dz])=>hAt(t.height, i % SIZE_X + dx, (i / SIZE_X | 0) + dz) === 0));
        if (banks.length) centres[0] = banks[Math.floor(rand(seed, 'bank') * banks.length)];
    }
    for(let i = 0, placed = 0; placed < want && i < 400; i++){
        const c = centres[i % clumps];
        const onBank = gen === 2 && i === 0;
        const x = c % SIZE_X + (onBank ? 0 : randInt(-3, 3, seed, 'tx', i));
        const z = (c / SIZE_X | 0) + (onBank ? 0 : randInt(-3, 3, seed, 'tz', i));
        if (!inColumnBounds(x, z) || t.material[columnIndex(x, z)] !== MAT.grass) continue;
        const cell = key(x, t.height[columnIndex(x, z)], z);
        const e = {
            type: 'placeBlock',
            cell,
            kind: 'tree',
            color: 'auto',
            from: null
        };
        if (!canApply(w, t, e).ok) continue;
        w = applyEdit(w, t, e);
        placed++;
    }
    for(let i = 0; w.blocks.size < ISLAND.trees[0] && i < 1000; i++){
        const c = grass[Math.floor(rand(seed, 'spare', i) * grass.length)];
        const e = {
            type: 'placeBlock',
            cell: key(c % SIZE_X, t.height[c], c / SIZE_X | 0),
            kind: 'tree',
            color: 'auto',
            from: null
        };
        if (canApply(w, t, e).ok) w = applyEdit(w, t, e);
    }
    return w;
}
export function heightAt(t, x, z) {
    return inColumnBounds(x, z) ? t.height[columnIndex(x, z)] : 0;
}
