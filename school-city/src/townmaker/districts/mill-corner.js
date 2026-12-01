import { columnIndex } from '../../core/grid.js';
import { CLAIM } from '../grower.js';
import { search } from '../frame.js';
import { fits, fromSquare, rectFlat, startDistrict, Local } from '../town.js';
import { pave } from '../route.js';
export function buildMillCorner(town, n, near = 12) {
    const { g, site } = town;
    const found = search(g, `mill-corner${n}`, (f)=>{
        if (!fits(g, f, -1, 0, 7, 6)) return null;
        const h = rectFlat(g, f, 0, 0, 7, 6);
        if (h < 0 || g.h(f.x(-1, 4), f.z(-1, 4)) === 0 || Math.abs(g.h(f.x(-1, 4), f.z(-1, 4)) - h) > 1) return null;
        if (site.waterDist[columnIndex(f.x(4, 3), f.z(4, 3))] < 2) return null;
        const d = fromSquare(town, f.x(4, 3), f.z(4, 3));
        if (d < 8) return null;
        return {
            score: Math.abs(d - near) - h * 1.5,
            data: h
        };
    });
    if (!found) return false;
    const f = found.frame, h = found.data;
    const M = new Local(g, f);
    const d = startDistrict(town, `mill-corner${n}`, f.x(4, 3), f.z(4, 3));
    M.claim(0, 0, 7, 6, CLAIM.built);
    for(let u = -1; u <= 7; u++)pave(g, f.x(u, 4), f.z(u, 4));
    for(let v = 1; v <= 3; v++)for(let u = 5; u <= 6; u++)M.floor('garden', u, v, h);
    for(let u = 2; u <= 3; u++)M.floor('garden', u, 6, h);
    for(let u = 5; u <= 6; u++)M.edge(u, h, 1, 0, 'fence');
    for(let v = 1; v <= 3; v++)M.edge(6, h, v, 1, 'fence');
    M.stack('windmill', 4, 2, 3, 0);
    M.house(3, 2, 3, 2, 2, `miller${n}`);
    M.house(1, 1, 1, 1, 2, `mill-cottage-a${n}`);
    M.house(2, 5, 2, 5, 1 + (g.chance(0.5, 'mill-cottage', n) ? 1 : 0), `mill-cottage-b${n}`);
    if (!town.pumps) M.put('fountain', 3, h, 5, 0);
    M.put('tree', 5, h, 5, 0);
    for (const v of [
        2,
        3,
        4,
        5,
        6
    ])M.put('fence', 0, h, v, 0);
    M.way(d, -1, 4);
    M.way(d, 7, 4);
    return true;
}
