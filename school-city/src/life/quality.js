let low = false;
export function setLifeLow(on) {
    low = on;
}
export function lifeLow() {
    return low;
}
export function phoneSized() {
    const g = globalThis;
    return typeof g.innerWidth === 'number' && typeof g.innerHeight === 'number' && Math.min(g.innerWidth, g.innerHeight) < 600;
}
