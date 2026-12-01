export const FLOOR_ID_BASE = 1 << 24;
export const EDGE_ID_BASE = 1 << 25;
export const CELL_POSITIONS = [
    'c',
    'n',
    'e',
    's',
    'w',
    'ne',
    'se',
    'sw',
    'nw'
];
export function isFeature(f, type) {
    return f.type === type;
}
export function isProp(p, type) {
    return p.type === type;
}
export function isActor(a, type) {
    return a.type === type;
}
export const EMPTY_NAV = {
    nodes: [],
    links: [],
    nodeAt: new Map(),
    linkStart: new Int32Array(1),
    linkOf: new Int32Array(0),
    doors: [],
    doorsOf: new Map(),
    part: new Int32Array(0),
    partFloors: new Int32Array(0),
    runs: [],
    runOf: new Int32Array(0)
};
