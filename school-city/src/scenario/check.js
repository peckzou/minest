import { key } from '../core/grid.js';
export function createCheck(plan, dressing, name = 'scenario') {
    const fail = (message)=>{
        throw new Error(`[${name}] ${message}`);
    };
    const show = (q)=>JSON.stringify(q);
    const cellOf = (c)=>key(c[0], c[1], c[2]);
    const structure = (x, y, z)=>{
        const id = plan.structureAt.get(key(x, y, z));
        const s = id !== undefined ? plan.structures.get(id) : undefined;
        return s ?? fail(`no block structure at (${x}, ${y}, ${z})`);
    };
    const features = (q = {})=>{
        const onId = q.on ? plan.structureAt.get(cellOf(q.on)) ?? plan.floorAt.get(cellOf(q.on)) ?? -1 : undefined;
        return plan.features.filter((f)=>(q.type === undefined || f.type === q.type) && (q.variant === undefined || f.variant === q.variant) && (q.at === undefined || f.cell === cellOf(q.at)) && (onId === undefined || f.structure === onId) && (q.dir === undefined || f.dir === q.dir) && (q.rule === undefined || f.rule === q.rule));
    };
    const sockets = (q = {})=>[
            ...plan.sockets,
            ...dressing.sockets
        ].filter((s)=>(q.type === undefined || s.type === q.type) && (q.at === undefined || s.cell === cellOf(q.at)) && (q.dir === undefined || s.dir === q.dir) && (q.rule === undefined || s.rule === q.rule));
    const matchItem = (list, q)=>list.filter((i)=>(q.type === undefined || i.type === q.type) && (q.variant === undefined || i.variant === q.variant) && (q.rule === undefined || i.rule === q.rule) && (q.at === undefined || i.at !== null && 'cell' in i.at && i.at.cell === cellOf(q.at)));
    const atLeast = (found, min, what, q)=>{
        if (found.length < min) fail(`expected at least ${min} ${what} matching ${show(q)}, found ${found.length}`);
        return found;
    };
    const none = (found, what, q)=>{
        if (found.length > 0) fail(`expected no ${what} matching ${show(q)}, found ${found.length}`);
    };
    return {
        ok (condition, message) {
            if (!condition) fail(message);
        },
        equal (actual, expected, what = 'value') {
            if (actual !== expected) fail(`${what}: expected ${String(expected)}, got ${String(actual)}`);
        },
        kind (x, y, z, kind) {
            const actual = plan.kinds.get(key(x, y, z));
            if (actual !== kind) fail(`kind at (${x}, ${y}, ${z}): expected ${kind}, got ${actual ?? 'nothing'}`);
        },
        structure,
        floorStructure (x, y, z) {
            const id = plan.floorAt.get(key(x, y, z));
            const s = id !== undefined ? plan.structures.get(id) : undefined;
            return s ?? fail(`no floor at (${x}, ${y}, ${z})`);
        },
        sameStructure (a, b) {
            if (structure(...a).id !== structure(...b).id) fail(`(${a}) and (${b}) should be one structure`);
        },
        differentStructures (a, b) {
            if (structure(...a).id === structure(...b).id) fail(`(${a}) and (${b}) should be different structures`);
        },
        role (x, y, z, role) {
            const actual = plan.roles.get(structure(x, y, z).id);
            if (actual?.role !== role) {
                fail(`role at (${x}, ${y}, ${z}): expected ${role}, got ${actual ? `${actual.role} (from ${actual.rule})` : 'none'}`);
            }
        },
        hasTag (x, y, z, tag) {
            if (!plan.tags.get(structure(x, y, z).id)?.has(tag)) fail(`structure at (${x}, ${y}, ${z}) lacks tag '${tag}'`);
        },
        features,
        hasFeature: (q, min = 1)=>atLeast(features(q), min, 'feature(s)', q),
        noFeature: (q)=>none(features(q), 'feature', q),
        sockets,
        hasSocket: (q, min = 1)=>atLeast(sockets(q), min, 'socket(s)', q),
        props: (q = {})=>matchItem(dressing.props, q),
        hasProp: (q, min = 1)=>atLeast(matchItem(dressing.props, q), min, 'prop(s)', q),
        noProp: (q)=>none(matchItem(dressing.props, q), 'prop', q),
        actors: (q = {})=>matchItem(dressing.actors, q),
        hasActor: (q, min = 1)=>atLeast(matchItem(dressing.actors, q), min, 'actor(s)', q),
        noActor: (q)=>none(matchItem(dressing.actors, q), 'actor', q),
        applied (ruleId) {
            let n = 0;
            for (const t of [
                ...plan.trace,
                ...dressing.trace
            ])if (t.rule === ruleId) n += t.applied;
            return n;
        }
    };
}
