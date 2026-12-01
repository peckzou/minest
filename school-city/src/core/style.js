const registry = new Map();
let version = 0;
export function defineStyle(name, values, ranges = {}) {
    const existing = registry.get(name);
    if (existing) {
        return existing.values;
    }
    const live = {
        ...values
    };
    registry.set(name, {
        name,
        values: live,
        ranges: ranges,
        defaults: {
            ...values
        }
    });
    return live;
}
export function allStyles() {
    return [
        ...registry.values()
    ].sort((a, b)=>a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}
export function setStyle(name, key, value) {
    const mod = registry.get(name);
    if (!mod) throw new Error(`setStyle: no style module '${name}'`);
    if (!(key in mod.values)) throw new Error(`setStyle: '${name}' has no value '${key}'`);
    mod.values[key] = value;
    version++;
}
export function resetStyles() {
    for (const mod of registry.values())Object.assign(mod.values, mod.defaults);
    version++;
}
export function styleVersion() {
    return version;
}
