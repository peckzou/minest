import { CELL_H, keyX, keyY, keyZ } from '../../core/grid.js';
export const SCARE_FRESH = 1.5;
export class ScareTable {
    seq = 0;
    towns = 0;
    list = [];
    zones = new Map();
    add(cell, radius, person, at) {
        const z = this.zones.get(cell);
        if (z && z.until >= at && z.person === person && z.radius >= radius) {
            z.until = at + SCARE_FRESH;
            return;
        }
        this.zones.set(cell, {
            x: keyX(cell) + 0.5,
            z: keyZ(cell) + 0.5,
            radius: Math.max(radius, z && z.until >= at ? z.radius : 0),
            person,
            until: at + SCARE_FRESH
        });
        this.list.push({
            seq: ++this.seq,
            x: keyX(cell) + 0.5,
            y: (keyY(cell) + 0.5) * CELL_H,
            z: keyZ(cell) + 0.5,
            radius,
            person,
            at
        });
    }
    danger(x, z, now, margin = 0) {
        for (const [cell, d] of this.zones){
            if (d.until < now) {
                this.zones.delete(cell);
                continue;
            }
            if (!d.person && Math.hypot(d.x - x, d.z - z) <= Math.min(d.radius, 12) + margin) return true;
        }
        return false;
    }
    since(seen) {
        const list = this.list;
        let i = list.length;
        while(i > 0 && list[i - 1].seq > seen)i--;
        return i === 0 ? list : list.slice(i);
    }
    latest() {
        for(let i = this.list.length - 1; i >= 0; i--)if (!this.list[i].person) return this.list[i];
        return null;
    }
    expire(now, keep = 2) {
        const list = this.list;
        let drop = 0;
        while(drop < list.length && now - list[drop].at > keep)drop++;
        if (drop > 0) list.splice(0, drop);
        if (this.zones.size > 0) {
            for (const [cell, z] of this.zones)if (z.until < now) this.zones.delete(cell);
        }
    }
    clear() {
        this.list.length = 0;
        this.zones.clear();
        this.towns = 0;
    }
}
const byStage = new WeakMap();
export function scaresOf(stage) {
    let t = byStage.get(stage);
    if (!t) byStage.set(stage, t = new ScareTable());
    return t;
}
export function scareDistance(s, x, z) {
    return Math.hypot(s.x - x, s.z - z);
}
