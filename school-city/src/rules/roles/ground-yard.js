import { keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { DIRS, edgeBetween, ground } from '../../resolve/facts/lib.js';
import { FACTS } from '../../style/facts.js';
function yardCell(f, c) {
    if (c === NO_CELL || keyY(c) !== ground(f, keyX(c), keyZ(c)) || keyY(c) === 0) return false;
    const k = f.kinds.get(c);
    return k === undefined || !KINDS[k].solid && k !== 'fence' && k !== 'wall';
}
function side(f, c, d) {
    if (edgeBetween(f, c, d)) return 'closed';
    const n = neighbor(c, d);
    if (n === NO_CELL) return 'open';
    const k = f.kinds.get(n);
    if (k !== undefined && (KINDS[k].solid || k === 'fence' || k === 'wall')) return 'closed';
    const y = keyY(c);
    const nh = ground(f, keyX(n), keyZ(n));
    if (nh === 0) return 'open';
    if (Math.abs(nh - y) >= 2) return 'closed';
    if (nh !== y) return 'open';
    return yardCell(f, n) ? 'yard' : 'closed';
}
export function yardAt(f, start, open) {
    if (open?.has(start) || !yardCell(f, start)) return null;
    const cells = [
        start
    ];
    const seen = new Set(cells);
    let enclosed = true;
    for(let i = 0; i < cells.length && enclosed; i++){
        const c = cells[i];
        for (const d of DIRS){
            const s = side(f, c, d);
            if (s === 'open') {
                enclosed = false;
                break;
            }
            if (s !== 'yard') continue;
            const n = neighbor(c, d);
            if (seen.has(n)) continue;
            seen.add(n);
            cells.push(n);
            if (cells.length > FACTS.courtyardMax) {
                enclosed = false;
                break;
            }
        }
    }
    if (enclosed) return cells;
    if (open) for (const c of cells)open.add(c);
    return null;
}
