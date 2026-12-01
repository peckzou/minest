import { CLAIM } from '../grower.js';
import { search } from '../frame.js';
import { fits, rectFlat, startDistrict, fromSquare, Local } from '../town.js';
import { pave } from '../route.js';
export function buildHousing(town, n, near) {
    const { g } = town;
    const townRow = n % 2 === 0;
    const wantL = g.int(6, 9, 'housing-len', n);
    const wantGap = g.chance(0.5, 'housing-gap', n) ? 1 : 2;
    const sizes = [];
    for(let L = wantL; L >= 5; L--)for (const gp of wantGap === 2 ? [
        2,
        1
    ] : [
        1
    ])sizes.push([
        L,
        gp
    ]);
    let found = null;
    let L = 0, gap = 0;
    for (const [len, gp] of sizes){
        const depth = gp + 6;
        found = search(g, `housing${n}`, (f)=>{
            if (!fits(g, f, 0, 0, len - 1, depth - 1)) return null;
            const h = rectFlat(g, f, 0, 0, len - 1, depth - 1);
            if (h < 0) return null;
            const d = fromSquare(town, f.x(len / 2, depth / 2), f.z(len / 2, depth / 2));
            if (d < 6) return null;
            return {
                score: Math.abs(d - near),
                data: h
            };
        });
        if (found) {
            L = len;
            gap = gp;
            break;
        }
    }
    if (!found) return false;
    const depth = gap + 6;
    const f = found.frame;
    const h = found.data;
    const T = new Local(g, f);
    const d = startDistrict(town, `housing${n}`, f.x(L / 2, depth / 2), f.z(L / 2, depth / 2));
    const vA = 2, vB = gap + 3, sB = gap + 5;
    T.claim(0, 1, L - 1, sB - 1, CLAIM.built);
    T.claim(-1, -1, L, depth, CLAIM.open);
    for(let u = 0; u < L; u++){
        pave(g, f.x(u, 0), f.z(u, 0));
        pave(g, f.x(u, sB), f.z(u, sB));
    }
    const bridgeAt = townRow && L >= 6 ? g.int(2, L - 4, 'bridge', n) : -1;
    const passage = (u)=>bridgeAt >= 0 && (u === bridgeAt + 1 || u === bridgeAt + 2);
    for(let u = 0; u < L; u++){
        if (passage(u)) {
            for(let v = 1; v <= vA + gap; v++)pave(g, f.x(u, v), f.z(u, v));
            continue;
        }
        if (g.chance(0.5, 'front-a', n, u)) T.floor('garden', u, 1, h);
        if (g.chance(0.45, 'front-b', n, u)) T.floor('garden', u, vB + 1, h);
    }
    for(let u = 0; u < L; u++)if (g.chance(0.35, 'picket', n, u) && !passage(u)) T.edge(u, h, 1, 0, 'fence');
    for(let u = 0; u < L; u++){
        if (passage(u)) continue;
        if (u === 0) {
            const c = T.house(0, vA, 1, vA, 1, `annex${n}`);
            T.put('house', 1, h + 1, vA, c);
            T.floor('plaza', 0, vA, h + 1);
            T.edge(0, h + 1, vA, 0, 'fence');
            T.edge(0, h + 1, vA, 3, 'fence');
            T.edge(0, h + 1, vA, 2, 'fence');
            u = 1;
            continue;
        }
        let floors = 2;
        if (townRow) floors = u === bridgeAt || u === bridgeAt + 3 ? 4 : g.chance(0.5, 'tall', n, u) ? 3 : 4;
        else if (g.chance(0.2, 'tall', n, u)) floors = 3;
        T.house(u, vA, u, vA, floors, `rowA${n}-${u}`);
    }
    if (bridgeAt >= 0) {
        T.put('auto', bridgeAt + 1, h + 2, vA, 'auto');
        T.put('auto', bridgeAt + 2, h + 2, vA, 'auto');
    }
    const jetty = g.int(1, L - 2, 'jetty', n);
    for(let u = 0; u < L; u++){
        const floors = g.chance(0.25, 'tallB', n, u) ? 3 : 2;
        const c = T.house(u, vB, u, vB, floors, `rowB${n}-${u}`);
        if (u === jetty) T.put('house', u, h + 1, vB + 1, c);
    }
    for(let v = vA + 1; v < vB; v++){
        T.put('wall', 0, h, v, 0);
        T.put('wall', L - 1, h, v, 0);
    }
    for (const [u, v] of [
        [
            0,
            0
        ],
        [
            L - 1,
            0
        ],
        [
            0,
            sB
        ],
        [
            L - 1,
            sB
        ]
    ])T.way(d, u, v);
    return true;
}
export function buildCourtyard(town, n, near) {
    const { g } = town;
    const found = search(g, `courtyard${n}`, (f)=>{
        if (!fits(g, f, 0, 0, 4, 4)) return null;
        const h = rectFlat(g, f, 0, 0, 4, 4);
        if (h < 0) return null;
        const d = fromSquare(town, f.x(2, 2), f.z(2, 2));
        if (d < 6) return null;
        return {
            score: Math.abs(d - near),
            data: h
        };
    });
    if (!found) return false;
    const f = found.frame;
    const T = new Local(g, f);
    const d = startDistrict(town, `courtyard${n}`, f.x(2, 2), f.z(2, 2));
    T.claim(0, 0, 3, 3, CLAIM.built);
    for(let u = 0; u <= 4; u++)pave(g, f.x(u, 4), f.z(u, 4));
    for(let v = 0; v <= 3; v++)pave(g, f.x(4, v), f.z(4, v));
    const ring = [];
    for(let u = 0; u <= 3; u++)ring.push([
        u,
        0
    ]);
    for(let v = 1; v <= 3; v++)ring.push([
        3,
        v
    ]);
    for(let u = 2; u >= 0; u--)ring.push([
        u,
        3
    ]);
    for(let v = 2; v >= 1; v--)ring.push([
        0,
        v
    ]);
    for (const [i, [u, v]] of ring.entries())T.house(u, v, u, v, 2 + (g.chance(0.35, 'court', n, i) ? 1 : 0), `court${n}-${i}`);
    T.way(d, 0, 4);
    T.way(d, 4, 0);
    return true;
}
