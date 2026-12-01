import { above, below, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { isFloorKind } from '../../core/kinds.js';
import { defineFact } from './api.js';
import { contentKeys, regionKey, RegionMemo, registerMemo } from './content-keys.fact.js';
import { boxOf, DIRS } from './lib.js';
const memo = registerMemo(new RegionMemo());
const REACH = 1;
export const structureInfo = defineFact('structureInfo', (f)=>{
    const out = new Map();
    const keys = contentKeys(f);
    const k = regionKey();
    memo.begin();
    for (const s of f.structures.values()){
        if (!s.cells.length || isFloorKind(s.kind)) continue;
        keys.around(s.cells, REACH, k);
        let info = memo.get(s.id, k);
        if (!info) memo.put(s.id, k, info = infoOf(f, s.id));
        out.set(s.id, info);
    }
    return out;
});
function infoOf(f, id) {
    const s = f.structures.get(id);
    const byLevel = new Map();
    const columns = new Set();
    const touches = new Map();
    const touch = (n)=>{
        if (n === NO_CELL) return null;
        const other = f.structureAt.get(n);
        if (other === undefined || other === s.id) return null;
        let t = touches.get(other);
        if (!t) touches.set(other, t = {
            sides: new Set(),
            above: false,
            below: false
        });
        return t;
    };
    const spans = new Map();
    for (const c of s.cells){
        const col = columnIndex(keyX(c), keyZ(c));
        columns.add(col);
        const y = keyY(c);
        const span = spans.get(col);
        if (!span) spans.set(col, [
            y,
            y
        ]);
        else {
            if (y < span[0]) span[0] = y;
            if (y > span[1]) span[1] = y;
        }
        const list = byLevel.get(keyY(c));
        if (list) list.push(col);
        else byLevel.set(keyY(c), [
            col
        ]);
        for (const d of DIRS)touch(neighbor(c, d))?.sides.add(d);
        const up = touch(above(c));
        if (up) up.above = true;
        const down = touch(below(c));
        if (down) down.below = true;
    }
    const box = boxOf(s.cells);
    let storeys = 0;
    for (const [lo, hi] of spans.values())storeys = Math.max(storeys, hi - lo + 1);
    return {
        id: s.id,
        kind: s.kind,
        cells: s.cells,
        minY: box.y0,
        maxY: box.y1,
        storeys,
        footprint: columns.size,
        footprintByLevel: byLevel,
        groundFootprint: byLevel.get(box.y0).length,
        box,
        touches: [
            ...touches
        ].sort((a, b)=>a[0] - b[0]).map(([id, t])=>({
                id,
                kind: f.structures.get(id).kind,
                sides: [
                    ...t.sides
                ].sort(),
                above: t.above,
                below: t.below
            }))
    };
}
