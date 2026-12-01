export function defineFact(name, compute) {
    if (!name) throw new Error('defineFact: a fact needs a name');
    const fact = (f)=>f.get(fact);
    Object.defineProperties(fact, {
        factName: {
            value: name,
            enumerable: true
        },
        compute: {
            value: compute
        },
        $type: {
            value: 'fact'
        }
    });
    return fact;
}
export function isFact(x) {
    return typeof x === 'function' && x.$type === 'fact';
}
const COMPUTING = Symbol('computing');
export function createFacts(base) {
    const cache = new Map();
    let shape = null;
    const facts = {
        world: base.world,
        terrain: base.terrain,
        seed: base.world.seed,
        kinds: base.kinds,
        structures: base.structures,
        structureAt: base.structureAt,
        floorAt: base.floorAt,
        edgeAt: base.edgeAt,
        supports: base.supports,
        get shape () {
            if (!shape) {
                throw new Error('facts.shape was read during the shape stage. Facts that use roles, features or sockets ' + 'are only available to decoration, urban and life rules; shape-stage rules read ctx.plan.');
            }
            return shape;
        },
        get shapeReady () {
            return shape !== null;
        },
        get (fact) {
            const hit = cache.get(fact);
            if (hit === COMPUTING) throw new Error(`fact '${fact.factName}' depends on itself`);
            if (hit !== undefined || cache.has(fact)) return hit;
            cache.set(fact, COMPUTING);
            try {
                const value = fact.compute(facts);
                cache.set(fact, value);
                return value;
            } catch (err) {
                cache.delete(fact);
                throw err;
            }
        },
        attachShape (plan) {
            shape = plan;
        }
    };
    return facts;
}
