import { multiply } from '../core/mat4.js';
import { anchorFrame, socketFallbackFrame } from './frames.js';
export function createLayout(input) {
    const { shape, dressing } = input;
    const anchorOf = input.anchors instanceof Map ? (id)=>input.anchors.get(id) : (id)=>input.anchors[id];
    const sockets = new Map();
    for (const s of shape.sockets)sockets.set(s.id, s);
    const items = new Map();
    const props = new Map();
    if (dressing) {
        for (const s of dressing.sockets)sockets.set(s.id, s);
        for (const p of dressing.props){
            items.set(p.id, p);
            props.set(p.id, p);
        }
        for (const a of dressing.actors)items.set(a.id, a);
    }
    const socketCache = new Map();
    const itemCache = new Map();
    const busy = new Set();
    const socket = (id)=>{
        const hit = socketCache.get(id);
        if (hit !== undefined) return hit;
        const s = sockets.get(id);
        let result = null;
        if (s && !busy.has(`s:${id}`)) {
            busy.add(`s:${id}`);
            const fromGenerator = anchorOf(id);
            if (fromGenerator) {
                result = Array.from(fromGenerator);
            } else {
                const owner = s.owner !== undefined ? props.get(s.owner) : undefined;
                if (owner) {
                    const placed = item(owner.id);
                    const local = placed ? input.propOutput?.(owner, placed.span)?.anchors?.[s.name ?? s.type] : undefined;
                    if (placed && local) result = multiply(placed.frame, local);
                }
                result ??= socketFallbackFrame(s);
            }
            busy.delete(`s:${id}`);
        }
        socketCache.set(id, result);
        return result;
    };
    const item = (id)=>{
        const hit = itemCache.get(id);
        if (hit !== undefined) return hit;
        const it = items.get(id);
        let result = null;
        if (it && it.at && !busy.has(`i:${id}`)) {
            busy.add(`i:${id}`);
            result = anchorFrame(it.at, socket);
            busy.delete(`i:${id}`);
        }
        itemCache.set(id, result);
        return result;
    };
    return {
        socket,
        item
    };
}
