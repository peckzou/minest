const KINDS = new Map();
export function registerKind(kind) {
    if (KINDS.has(kind.id)) throw new Error(`activity kind registered twice: ${kind.id}`);
    KINDS.set(kind.id, kind);
}
export function getKind(id) {
    return KINDS.get(id);
}
export function kindIds() {
    return [
        ...KINDS.keys()
    ];
}
