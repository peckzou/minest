import { allRules } from './engine/discover.js';
import { runDressingStage, runShapeStage } from './engine/run.js';
import { islandOf } from '../terrain/land.js';
import { resolveKinds } from './kinds.js';
import { buildNav } from './nav.js';
import { withoutRuinedDressing } from './ruins.js';
import { buildStructures } from './structures.js';
import { resolveSupports } from './supports.js';
export function resolveShape(w, t, opts = {}) {
    t = islandOf(w, t);
    const kinds = resolveKinds(w, t);
    const { structures, structureAt, floorAt, edgeAt } = buildStructures(w, t, kinds);
    const supports = resolveSupports(w, t, kinds);
    return runShapeStage({
        world: w,
        terrain: t,
        kinds,
        structures,
        structureAt,
        floorAt,
        edgeAt,
        supports
    }, opts.rules ?? allRules(), opts);
}
export function resolveDressing(shape, opts = {}) {
    return withoutRuinedDressing(shape, runDressingStage(shape, opts.rules ?? allRules(), {
        buildNav
    }, opts));
}
export function resolveTown(w, t, opts = {}) {
    const shape = resolveShape(w, t, opts);
    return {
        shape,
        dressing: resolveDressing(shape, opts)
    };
}
