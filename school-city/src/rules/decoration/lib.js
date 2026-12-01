import { columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ } from '../../core/grid.js';
import { hash, rand } from '../../core/rand.js';
export function lucky(seed, rule, anchor, k, p) {
    return rand(seed, rule, anchor, k) < p;
}
export function choose(seed, rule, anchor, k, n) {
    return hash(seed, rule, anchor, k) % Math.max(1, n);
}
export function heightAt(f, x, z) {
    return inColumnBounds(x, z) ? f.terrain.height[columnIndex(x, z)] : 0;
}
export function groundBeside(f, cell, d) {
    const x = keyX(cell) + DIR4[d][0], z = keyZ(cell) + DIR4[d][1];
    const h = heightAt(f, x, z);
    return h > 0 ? key(x, h, z) : -1;
}
export function onGround(f, cell) {
    return keyY(cell) === heightAt(f, keyX(cell), keyZ(cell));
}
export function columnSteps(a, b) {
    return Math.abs(keyX(a) - keyX(b)) + Math.abs(keyZ(a) - keyZ(b));
}
export function townColor(seed) {
    const strong = [
        0,
        2,
        3,
        4,
        6,
        0,
        3
    ];
    return strong[hash(seed, 'town-colour') % strong.length];
}
export function baseLevel(s) {
    let y = 99;
    for (const c of s.cells)y = Math.min(y, keyY(c));
    return y;
}
export const WORKING_ROLES = new Set([
    'warehouse',
    'barn',
    'smithy',
    'forge-chimney'
]);
