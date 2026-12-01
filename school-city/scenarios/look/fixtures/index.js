import * as __glob0 from "./dodont.gen.js";
import * as __glob1 from "./floors.gen.js";
import * as __glob2 from "./house.gen.js";
import * as __glob3 from "./marble.gen.js";
import * as __glob4 from "./pillar.gen.js";
import * as __glob5 from "./stairs.gen.js";
import * as __glob6 from "./swatches.gen.js";
import * as __glob7 from "./tree.gen.js";
import * as __glob8 from "./lamp.part.js";
import { collectGenerators, collectParts, allGenerators, allParts } from '../../../src/gen/discover.js';
import { overrideRegistries } from '../../../src/render/registries.js';
export const LOOK_SEED = 0x100c00;
export const isLookSeed = (seed)=>seed >= LOOK_SEED && seed < LOOK_SEED + 256;
const fixtureGenerators = collectGenerators(({
  "./dodont.gen.ts": __glob0,
  "./floors.gen.ts": __glob1,
  "./house.gen.ts": __glob2,
  "./marble.gen.ts": __glob3,
  "./pillar.gen.ts": __glob4,
  "./stairs.gen.ts": __glob5,
  "./swatches.gen.ts": __glob6,
  "./tree.gen.ts": __glob7
}));
const fixtureParts = collectParts(({
  "./lamp.part.ts": __glob8
}));
export const lookGenerators = {
    has: (kind)=>fixtureGenerators.has(kind) || allGenerators().has(kind),
    forKind: (kind)=>fixtureGenerators.has(kind) ? fixtureGenerators.forKind(kind) : allGenerators().forKind(kind),
    build: (s, plan, parts)=>lookGenerators.forKind(s.kind).build(s, plan, parts),
    layers: ()=>[
            ...allGenerators().layers(),
            ...fixtureGenerators.layers()
        ]
};
export const lookParts = {
    has: (category, type)=>fixtureParts.has(category, type) || allParts().has(category, type),
    list: ()=>[
            ...fixtureParts.list(),
            ...allParts().list()
        ],
    feature: (item, env)=>(fixtureParts.has('feature', item.type) ? fixtureParts : allParts()).feature(item, env),
    prop: (item, env)=>(fixtureParts.has('prop', item.type) ? fixtureParts : allParts()).prop(item, env),
    actor: (item, env)=>(fixtureParts.has('actor', item.type) ? fixtureParts : allParts()).actor(item, env)
};
overrideRegistries({
    name: 'look-fixtures',
    match: (plan)=>isLookSeed(plan.world.seed),
    generators: lookGenerators,
    parts: lookParts
});
