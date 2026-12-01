import { neighbor, NO_CELL, opposite } from '../core/grid.js';
import { ruinUninhabitable } from '../world/damage.js';
import { hashDressing, hashItem } from './engine/hash.js';
export function ruinedStructures(shape) {
    const out = new Set();
    for (const [cell, b] of shape.world.blocks){
        if (!ruinUninhabitable(b.ruin)) continue;
        const s = shape.structureAt.get(cell);
        if (s !== undefined) out.add(s);
    }
    return out;
}
export function fallenLadders(shape, dressing, ruined) {
    const out = new Set();
    for (const p of dressing.props){
        if (p.type !== 'ladder' || !('cell' in p.at) || p.at.face === undefined) continue;
        const behind = neighbor(p.at.cell, opposite(p.at.face));
        const s = behind === NO_CELL ? undefined : shape.structureAt.get(behind);
        if (s !== undefined && ruined.has(s) && shape.structures.get(s)?.kind === 'tree') out.add(p.id);
    }
    return out;
}
export function withoutRuinedDressing(shape, dressing) {
    const ruined = ruinedStructures(shape);
    if (ruined.size === 0) return dressing;
    const inRuin = (cell)=>{
        if (cell === undefined) return false;
        const s = shape.structureAt.get(cell);
        return s !== undefined && ruined.has(s);
    };
    const sockets = new Map();
    for (const s of shape.sockets)sockets.set(s.id, s);
    for (const s of dressing.sockets)sockets.set(s.id, s);
    const gone = new Set();
    for (const f of shape.features)if (ruined.has(f.structure)) gone.add(f.id);
    const fallen = fallenLadders(shape, dressing, ruined);
    const socketGone = (id)=>{
        const s = sockets.get(id);
        if (!s) return false;
        return gone.has(id) || s.structure !== undefined && ruined.has(s.structure) || inRuin(s.cell) || s.owner !== undefined && (gone.has(s.owner) || fallen.has(s.owner));
    };
    const anchorGone = (at)=>{
        if (!at) return false;
        if ('socket' in at) return socketGone(at.socket);
        if ('cell' in at) return inRuin(at.cell);
        return socketGone(at.from) || socketGone(at.to);
    };
    let changed = true;
    while(changed){
        changed = false;
        for (const s of sockets.values()){
            if (!gone.has(s.id) && socketGone(s.id)) {
                gone.add(s.id);
                changed = true;
            }
        }
        for (const p of dressing.props){
            if (!gone.has(p.id) && anchorGone(p.at)) {
                gone.add(p.id);
                changed = true;
            }
        }
    }
    const keepProp = (p)=>!gone.has(p.id);
    const keepActor = (a)=>!anchorGone(a.at) && !(a.home !== undefined && ruined.has(a.home));
    const fell = (p)=>{
        if (!fallen.has(p.id)) return p;
        const down = {
            ...p,
            params: {
                ...p.params,
                fallen: 1
            }
        };
        down.hash = hashItem(down);
        return down;
    };
    const props = dressing.props.filter(keepProp).map(fell);
    const actors = dressing.actors.filter(keepActor);
    const kept = dressing.sockets.filter((s)=>!gone.has(s.id));
    if (fallen.size === 0 && props.length === dressing.props.length && actors.length === dressing.actors.length && kept.length === dressing.sockets.length) {
        return dressing;
    }
    const plan = {
        ...dressing,
        props,
        actors,
        sockets: kept,
        hash: 0
    };
    plan.hash = hashDressing(plan);
    return plan;
}
