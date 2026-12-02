export function collectExports(modules, is) {
    const out = [];
    for (const file of Object.keys(modules).sort()){
        const mod = modules[file];
        if (!mod || typeof mod !== 'object') continue;
        for (const name of Object.keys(mod).sort()){
            const value = mod[name];
            if (is(value)) out.push({
                item: value,
                file
            });
        }
    }
    return out;
}
