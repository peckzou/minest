export function defineBehaviour(b) {
    const category = b.prop !== undefined ? 'prop' : 'actor';
    const type = b.prop ?? b.actor;
    if (!type) throw new Error('defineBehaviour: give one of prop or actor');
    return Object.freeze({
        $type: 'behaviour',
        category,
        type,
        hooks: {
            create: b.create,
            update: b.update,
            changed: b.changed,
            dispose: b.dispose
        }
    });
}
export function isBehaviour(x) {
    return typeof x === 'object' && x !== null && x.$type === 'behaviour';
}
export function defineSystem(s) {
    if (!s.id) throw new Error('defineSystem: a system needs an id');
    return Object.freeze({
        ...s,
        $type: 'system'
    });
}
export function isSystem(x) {
    return typeof x === 'object' && x !== null && x.$type === 'system';
}
