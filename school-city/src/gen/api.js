import { multiply } from '../core/mat4.js';
import { hash, rand } from '../core/rand.js';
import { featureFrame } from './frames.js';
import { MeshBuilder } from './mesh.js';
export function definePart(p) {
    const category = p.feature !== undefined ? 'feature' : p.prop !== undefined ? 'prop' : 'actor';
    const type = p.feature ?? p.prop ?? p.actor;
    if (!type) throw new Error('definePart: give one of feature, prop or actor');
    return Object.freeze({
        $type: 'part',
        category,
        type,
        build: p.build
    });
}
export function isPart(x) {
    return typeof x === 'object' && x !== null && x.$type === 'part';
}
export function createPartRegistry(parts, fallback) {
    const table = new Map();
    for (const p of parts){
        const k = `${p.category}:${p.type}`;
        if (table.has(k)) throw new Error(`two parts draw the ${p.category} type '${p.type}'`);
        table.set(k, p);
    }
    const run = (category, item, env)=>{
        const base = env.structure ? env.structure.seed : env.plan.world.seed;
        const seed = hash(base, item.id);
        const ctx = {
            plan: env.plan,
            structure: env.structure,
            seed,
            rand: (...p)=>rand(seed, ...p),
            span: env.span ?? 0,
            mesh: ()=>new MeshBuilder({
                    ink: item.id
                }),
            parts: registry
        };
        const part = table.get(`${category}:${item.type}`);
        return part ? part.build(item, ctx) : fallback(category, item, ctx);
    };
    const registry = {
        has: (category, type)=>table.has(`${category}:${type}`),
        list: ()=>[
                ...table.values()
            ],
        feature: (item, env)=>run('feature', item, env),
        prop: (item, env)=>run('prop', item, env),
        actor: (item, env)=>run('actor', item, env)
    };
    return registry;
}
export function defineGenerator(g) {
    return Object.freeze({
        ...g,
        $type: 'generator'
    });
}
export function isGenerator(x) {
    return typeof x === 'object' && x !== null && x.$type === 'generator';
}
export function defineLayer(l) {
    if (!l.layer) throw new Error('defineLayer: a layer needs a name');
    return Object.freeze({
        ...l,
        $type: 'layer'
    });
}
export function isLayer(x) {
    return typeof x === 'object' && x !== null && x.$type === 'layer';
}
export function createGeneratorRegistry(generators, layers, fallback) {
    const byKind = new Map();
    for (const g of generators){
        if (byKind.has(g.kind)) throw new Error(`two generators draw the kind '${g.kind}'`);
        byKind.set(g.kind, g);
    }
    const names = new Set();
    for (const l of layers){
        if (names.has(l.layer)) throw new Error(`two layers are named '${l.layer}'`);
        names.add(l.layer);
    }
    const sortedLayers = [
        ...layers
    ].sort((a, b)=>a.layer < b.layer ? -1 : a.layer > b.layer ? 1 : 0);
    const fallbacks = new Map();
    const forKind = (kind)=>{
        const real = byKind.get(kind);
        if (real) return real;
        let fb = fallbacks.get(kind);
        if (!fb) fallbacks.set(kind, fb = defineGenerator({
            kind,
            build: fallback
        }));
        return fb;
    };
    return {
        has: (kind)=>byKind.has(kind),
        forKind,
        build: (s, plan, parts)=>forKind(s.kind).build(s, plan, parts),
        layers: ()=>sortedLayers
    };
}
export function placeFeature(b, anchors, f, at, env) {
    const out = env.parts.feature(f, {
        plan: env.plan,
        structure: env.structure
    });
    b.add(out.mesh, at);
    for (const s of env.plan.socketsByOwner.get(f.id) ?? []){
        const local = out.anchors?.[s.name ?? s.type];
        if (local) anchors[s.id] = multiply(at, local);
    }
}
export function placeFeatures(b, anchors, s, plan, parts, frame) {
    for (const f of plan.featuresByStructure.get(s.id) ?? []){
        const custom = frame?.(f);
        if (custom === null) continue;
        const at = custom ?? featureFrame(f);
        if (at) placeFeature(b, anchors, f, at, {
            plan,
            structure: s,
            parts
        });
    }
}
