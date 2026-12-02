import { SIZE_X, SIZE_Z } from '../core/grid.js';
import { allRules } from '../resolve/engine/discover.js';
import { resolveDressing, resolveShape } from '../resolve/index.js';
import { generateTerrain, initialWorld } from '../terrain/terrain.js';
import { emptyWorld } from '../world/world.js';
import { TerrainBuilder, TownBuilder } from './builder.js';
import { createCheck } from './check.js';
const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9.-]*$/;
export function scenario(def) {
    if (!NAME_PATTERN.test(def.name)) {
        throw new Error(`scenario: name '${def.name}' must be letters, digits, dots and dashes (it becomes a file name)`);
    }
    return Object.freeze({
        ...def,
        $type: 'scenario'
    });
}
export function isScenario(x) {
    return typeof x === 'object' && x !== null && x.$type === 'scenario';
}
export function flatTerrain(seed) {
    const t = new TerrainBuilder(seed);
    t.rect(4, 4, SIZE_X - 5, SIZE_Z - 5, 1);
    return t.build();
}
export function buildScenario(s) {
    let terrain;
    const gen = s.terrain === 'generated' && s.terrainGen === 2 ? 2 : 1;
    if (s.terrain === 'generated') terrain = generateTerrain(s.seed, gen);
    else if (typeof s.terrain === 'function') {
        const t = new TerrainBuilder(s.seed);
        s.terrain(t);
        terrain = t.build();
    } else terrain = flatTerrain(s.seed);
    const start = s.startingTrees ? initialWorld(s.seed, terrain, gen) : emptyWorld(s.seed, gen);
    const b = new TownBuilder(start, terrain, s.name);
    s.build(b);
    const world = b.world;
    const cameras = s.cameras && s.cameras.length > 0 ? s.cameras : [
        frameCamera(world)
    ];
    return {
        scenario: s,
        terrain,
        world,
        cameras
    };
}
export function scenarioResolveOptions(s, opts = {}) {
    if (!s.rules || s.rules.length === 0) return opts;
    return {
        ...opts,
        rules: [
            ...opts.rules ?? allRules(),
            ...s.rules
        ]
    };
}
export function resolveScenario(s, opts) {
    const built = buildScenario(s);
    const withOwn = scenarioResolveOptions(s, opts);
    const shape = resolveShape(built.world, built.terrain, withOwn);
    const dressing = resolveDressing(shape, withOwn);
    return {
        ...built,
        shape,
        dressing
    };
}
export function checkScenario(s) {
    const r = resolveScenario(s);
    s.expect?.(r.shape, r.dressing, createCheck(r.shape, r.dressing, s.name));
    return r;
}
export function frameCamera(world) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y1 = 0;
    const see = (k)=>{
        const x = k & 255, z = k >> 8 & 255, y = k >> 16;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z + 1);
        y1 = Math.max(y1, y + 1);
    };
    for (const k of world.blocks.keys())see(k);
    for (const k of world.floors.keys())see(k);
    for (const e of world.edges.keys())see(e >> 1);
    if (x0 === Infinity) return {
        yaw: 45,
        pitch: 35,
        zoom: 1.4,
        target: [
            SIZE_X / 2,
            1,
            SIZE_Z / 2
        ]
    };
    const extent = Math.max(x1 - x0, z1 - z0) * 1.3 + y1 * 0.8 + 5;
    return {
        yaw: 45,
        pitch: 35,
        zoom: Math.min(8, Math.max(1, SIZE_Z / extent)),
        target: [
            (x0 + x1) / 2,
            Math.max(1, y1 / 2),
            (z0 + z1) / 2
        ]
    };
}
export function cameraName(cameras, index) {
    return cameras[index]?.name ?? String(index);
}
