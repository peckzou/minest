import { allChunks } from '../../core/grid.js';
import { buildTerrainChunk, terrainLayer } from '../../gen/terrain/terrain.gen.js';
import { resolveShape } from '../../resolve/index.js';
import { buildScenario, scenarioResolveOptions } from '../../scenario/index.js';
import { findScenario } from '../../scenario/discover.js';
import { generateIsland2 } from '../../terrain/terrain2.js';
import { generateTerrain, initialWorld } from '../../terrain/terrain.js';
import { randomLandEdit } from '../../world/land-edits.js';
import { applyEdit } from '../../world/world.js';
import { createStagedResolver } from '../../resolve/staged.js';
const now = ()=>performance.now();
function rebuilt(prev, next) {
    let n = 0, ms = 0;
    for (const c of allChunks()){
        if (terrainLayer.hash(c, prev) === terrainLayer.hash(c, next)) continue;
        n++;
        const a = now();
        terrainLayer.build(c, next, undefined);
        ms += now() - a;
    }
    return {
        n,
        ms
    };
}
export function main(runs = 30) {
    const scn = findScenario('bench-2000');
    const built = buildScenario(scn);
    const opts = scenarioResolveOptions(scn);
    const base = built.terrain;
    let world = built.world;
    const resolver = createStagedResolver(base, {
        ...opts,
        clock: now
    });
    let prev = resolver.update(world);
    resolver.poll();
    const ruleMs = new Map();
    const shapeMs = [], dressingMs = [], chunks = [], chunkMs = [];
    for(let i = 0; i < runs + 5; i++){
        let e = null;
        for(let k = 0; k < 20 && !e; k++){
            const cand = randomLandEdit(world, base, 91, i * 20 + k);
            if (cand && cand.type === 'land' && cand.up.length + cand.down.length === 1) e = cand;
        }
        if (!e) continue;
        world = applyEdit(world, base, e);
        const a = now();
        const shape = resolver.update(world);
        if (i >= 5) for (const t of shape.trace)ruleMs.set(t.rule, (ruleMs.get(t.rule) ?? 0) + (t.ms ?? 0));
        const b = now();
        resolver.poll();
        const c = now();
        const r = rebuilt(prev, shape);
        prev = shape;
        if (i < 5) continue;
        shapeMs.push(b - a);
        dressingMs.push(c - b);
        chunks.push(r.n);
        chunkMs.push(r.ms);
    }
    let steepSeed = 5;
    for(let s = 1; s < 60; s++)if (generateIsland2(s, (x)=>generateTerrain(x, 1)).character === 'steep') {
        steepSeed = s;
        break;
    }
    const t = generateTerrain(steepSeed, 2);
    const w = initialWorld(steepSeed, t, 2);
    const plan = resolveShape(w, t);
    const steepChunkMs = [];
    for(let k = 0; k < 3; k++){
        for (const ch of allChunks()){
            const a = now();
            buildTerrainChunk(ch, plan).build();
            if (k === 2) steepChunkMs.push(now() - a);
        }
    }
    const slowest = [
        ...ruleMs
    ].sort((p, q)=>q[1] - p[1]).slice(0, 10).map(([r, ms])=>`${r} ${(ms / runs).toFixed(2)}`);
    return {
        slowest,
        blocks: world.blocks.size,
        shapeMs,
        dressingMs,
        chunks,
        chunkMs,
        steepSeed,
        steepChunkMs
    };
}
