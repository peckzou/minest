import { DIR4, keyX, keyY, keyZ, opposite, turn } from '../../core/grid.js';
import { SHIPYARD } from '../../style/shipyard.js';
import { deckTaken, dockSide, freeWater, isShore } from './dock-shape.js';
export function yardShape(f, cells) {
    const len = cells.length / 3;
    if (!Number.isInteger(len) || len < SHIPYARD.slipMin) return null;
    let x0 = 99, x1 = -1, z0 = 99, z1 = -1;
    for (const c of cells){
        if (keyY(c) !== 0) return null;
        x0 = Math.min(x0, keyX(c));
        x1 = Math.max(x1, keyX(c));
        z0 = Math.min(z0, keyZ(c));
        z1 = Math.max(z1, keyZ(c));
    }
    const w = x1 - x0 + 1, d = z1 - z0 + 1;
    const alongZ = w === 3 && d === len, alongX = d === 3 && w === len;
    if (!alongZ && !alongX) return null;
    const at = (along, across)=>{
        const x = alongX ? x0 + along : x0 + across, z = alongX ? z0 + across : z0 + along;
        return cells.find((c)=>keyX(c) === x && keyZ(c) === z);
    };
    const row = (along)=>[
            0,
            1,
            2
        ].map((k)=>at(along, k));
    const back = alongX ? 3 : 0;
    const ends = [
        {
            cells: row(0),
            out: back
        },
        {
            cells: row(len - 1),
            out: opposite(back)
        }
    ];
    const landEnd = (e)=>e.cells.every((c)=>isShore(dockSide(f, c, e.out))) && e.cells.some((c)=>dockSide(f, c, e.out) === 'land');
    const seaEnd = (e)=>e.cells.every((c)=>dockSide(f, c, e.out) === 'open');
    let fromLand;
    if (landEnd(ends[0]) && seaEnd(ends[1])) fromLand = true;
    else if (landEnd(ends[1]) && seaEnd(ends[0])) fromLand = false;
    else return null;
    const seaward = fromLand ? opposite(back) : back;
    const order = (k)=>{
        const col = [];
        for(let i = 0; i < len; i++)col.push(at(fromLand ? i : len - 1 - i, k));
        return col;
    };
    const cols = [
        order(0),
        order(1),
        order(2)
    ];
    const leftDir = turn(seaward, 3);
    const [dx, dz] = DIR4[leftDir];
    const lowFirst = dx + dz < 0;
    const left = lowFirst ? cols[0] : cols[2], right = lowFirst ? cols[2] : cols[0];
    const slip = cols[1];
    for (const [col, side] of [
        [
            left,
            leftDir
        ],
        [
            right,
            opposite(leftDir)
        ]
    ]){
        for(let i = 1; i < len; i++)if (dockSide(f, col[i], side) !== 'open') return null;
    }
    if (slip.some((c)=>deckTaken(f, c))) return null;
    const [sx, sz] = DIR4[seaward];
    for (const c of [
        left[len - 1],
        slip[len - 1],
        right[len - 1]
    ])if (!freeWater(f, keyX(c) + sx, keyZ(c) + sz)) return null;
    const end = slip[len - 1];
    if (!freeWater(f, keyX(end) + sx * 2, keyZ(end) + sz * 2)) return null;
    return {
        slip,
        left,
        right,
        seaward,
        ship: len >= SHIPYARD.galleonAt ? 'galleon' : 'cog'
    };
}
const SHEDS = new Set([
    'warehouse',
    'barn'
]);
export function shedOf(plan, yard) {
    const land = [
        yard.left[0],
        yard.slip[0],
        yard.right[0]
    ];
    let best = null;
    let bestD = Infinity;
    for (const [id, r] of plan.roles){
        if (!SHEDS.has(r.role)) continue;
        const s = plan.structures.get(id);
        if (!s) continue;
        let d = Infinity;
        for (const c of s.cells)for (const l of land)d = Math.min(d, Math.max(Math.abs(keyX(c) - keyX(l)), Math.abs(keyZ(c) - keyZ(l))));
        if (d <= SHIPYARD.shedReach && (d < bestD || d === bestD && best !== null && id < best)) {
            best = id;
            bestD = d;
        }
    }
    return best;
}
