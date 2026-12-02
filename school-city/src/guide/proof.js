export function contentsOf(shape, dressing) {
    const roles = new Set();
    for (const r of shape.roles.values())roles.add(r.role);
    const autoKinds = new Set();
    for (const [cell, block] of shape.world.blocks){
        if (block.kind !== 'auto') continue;
        const kind = shape.kinds.get(cell);
        if (kind) autoKinds.add(kind);
    }
    return {
        roles,
        autoKinds,
        props: dressing ? propsOf(dressing) : null
    };
}
export function propsOf(dressing) {
    const props = new Set();
    for (const p of dressing.props){
        props.add(p.rule);
        props.add(`${p.rule}|${p.type}`);
    }
    for (const a of dressing.actors){
        props.add(`actor:${a.rule}`);
        props.add(`actor:${a.rule}|${a.type}`);
    }
    for (const s of dressing.sockets)props.add(`socket:${s.rule}`);
    return props;
}
export function holds(proof, town) {
    if ('role' in proof) return town.roles.has(proof.role);
    if ('autoKinds' in proof) return proof.autoKinds.every((k)=>town.autoKinds.has(k));
    if (!town.props) return null;
    if ('socket' in proof) return town.props.has(`socket:${proof.socket.rule}`);
    if ('actor' in proof) return town.props.has(`actor:${proof.actor.rule}${proof.actor.type ? `|${proof.actor.type}` : ''}`);
    return town.props.has(proof.prop.type ? `${proof.prop.rule}|${proof.prop.type}` : proof.prop.rule);
}
