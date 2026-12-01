import { columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_Y } from '../../core/grid.js';
import { contentKeys, regionKey, RegionMemo, registerMemo } from './content-keys.fact.js';
import { boxOf, DIRS, edgeCellsOf, largestSquare } from './lib.js';
export function regionNeighbours(f, cell) {
    const id = f.floorAt.get(cell);
    if (id === undefined) return [];
    const out = [];
    const onTerrain = (c)=>keyY(c) === f.terrain.height[columnIndex(keyX(c), keyZ(c))];
    for (const d of DIRS){
        const n = neighbor(cell, d);
        if (n === NO_CELL) continue;
        if (f.floorAt.get(n) === id) {
            out.push({
                cell: n,
                dir: d
            });
            continue;
        }
        if (!onTerrain(cell)) continue;
        for (const dy of [
            1,
            -1
        ]){
            const m = n + dy * (1 << 12);
            const y = keyY(n) + dy;
            if (y >= 0 && y < SIZE_Y && f.floorAt.get(m) === id && onTerrain(m)) out.push({
                cell: m,
                dir: d
            });
        }
    }
    return out;
}
const memo = registerMemo(new RegionMemo());
let memoFacts = null;
export function floorRegions(f, kind) {
    if (memoFacts !== f) {
        memoFacts = f;
        memo.begin();
    }
    const keys = contentKeys(f);
    const k = regionKey();
    const out = [];
    for (const s of f.structures.values()){
        if (s.kind !== kind) continue;
        keys.around(s.cells, 0, k);
        let r = memo.get(s.id, k);
        if (!r || r.kind !== kind) {
            r = {
                id: s.id,
                kind,
                cells: s.cells,
                area: s.cells.length,
                box: boxOf(s.cells),
                edgeCells: edgeCellsOf(s.cells),
                largestSquare: largestSquare(s.cells)
            };
            memo.put(s.id, k, r);
        }
        out.push(r);
    }
    return out.sort((a, b)=>a.id - b.id);
}
export class FloorRegionMemo {
    reach;
    memo = registerMemo(new RegionMemo());
    k = regionKey();
    constructor(reach){
        this.reach = reach;
    }
    begin() {
        this.memo.begin();
    }
    get(f, r, make) {
        contentKeys(f).around(r.cells, this.reach, this.k);
        let v = this.memo.get(r.id, this.k);
        if (v === undefined) this.memo.put(r.id, this.k, v = make());
        return v;
    }
}
