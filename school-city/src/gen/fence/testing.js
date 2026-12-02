import { key } from '../../core/grid.js';
import { createPartRegistry } from '../api.js';
import { fallbackPart } from '../fallback.js';
import railing from '../../parts/ground/railing.part.js';
import { resolveTown } from '../../resolve/index.js';
import J18 from '../../rules/joinery/J18.stairs.rule.js';
import J19 from '../../rules/joinery/J19.edge-railing.rule.js';
import J20 from '../../rules/joinery/J20.fence-wall-runs.rule.js';
import RE01 from '../../rules/roles/R-E01.fence-style.rule.js';
import RE02 from '../../rules/roles/R-E02.wall-style.rule.js';
import { flatTerrain, TownBuilder } from '../../scenario/index.js';
import { emptyWorld } from '../../world/world.js';
export const EDGE_RULES = [
    RE01,
    RE02,
    J18,
    J19,
    J20
];
export const edgeParts = createPartRegistry([
    railing
], fallbackPart);
export function town(build, seed = 3) {
    const terrain = flatTerrain(seed);
    const b = new TownBuilder(emptyWorld(seed), terrain);
    build(b);
    return resolveTown(b.world, terrain, {
        rules: EDGE_RULES
    }).shape;
}
export function blockStructure(plan, x, y, z) {
    const id = plan.structureAt.get(key(x, y, z));
    const s = id === undefined ? undefined : plan.structures.get(id);
    if (!s) throw new Error(`no block structure at (${x}, ${y}, ${z})`);
    return s;
}
export function edgeStructure(plan, edge) {
    const id = plan.edgeAt.get(edge);
    const s = id === undefined ? undefined : plan.structures.get(id);
    if (!s) throw new Error(`no run holds edge ${edge}`);
    return s;
}
