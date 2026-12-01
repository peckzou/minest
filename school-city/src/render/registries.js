import { allGenerators, allParts } from '../gen/discover.js';
const overrides = new Map();
export function overrideRegistries(o) {
    overrides.set(o.name, o);
}
export function registriesFor(plan) {
    for (const o of overrides.values()){
        if (o.match(plan)) return {
            generators: o.generators ?? allGenerators(),
            parts: o.parts ?? allParts()
        };
    }
    return {
        generators: allGenerators(),
        parts: allParts()
    };
}
