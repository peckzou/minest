import { key } from '../../core/grid.js';
import { allGenerators, allParts } from '../../gen/discover.js';
import { resolveTown } from '../../resolve/index.js';
import { flatTerrain, TerrainBuilder, TownBuilder } from '../../scenario/index.js';
import { emptyWorld } from '../../world/world.js';
export function town(build, opts = {}) {
    const seed = opts.seed ?? 7;
    let terrain = flatTerrain(seed);
    if (opts.terrain) {
        const t = new TerrainBuilder(seed);
        opts.terrain(t);
        terrain = t.build();
    }
    const b = new TownBuilder(emptyWorld(seed), terrain);
    build(b);
    const plan = resolveTown(b.world, terrain).shape;
    const at = (x, y, z)=>{
        const id = plan.structureAt.get(key(x, y, z));
        if (id === undefined) throw new Error(`no structure at ${x}, ${y}, ${z}`);
        return plan.structures.get(id);
    };
    const draw = (s)=>allGenerators().build(s, plan, allParts()).mesh;
    return {
        plan,
        at,
        draw,
        drawAt: (x, y, z)=>draw(at(x, y, z))
    };
}
export function inksWhere(mesh, where) {
    const out = new Set();
    for(let v = 0; v < mesh.inkId.length; v += 3){
        let all = true;
        for(let k = 0; k < 3; k++){
            const i = (v + k) * 3;
            if (!where(mesh.position[i], mesh.position[i + 1], mesh.position[i + 2])) all = false;
        }
        if (all) out.add(mesh.inkId[v]);
    }
    return out;
}
