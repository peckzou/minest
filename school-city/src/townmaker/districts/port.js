import { columnIndex, key } from '../../core/grid.js';
import { CLAIM } from '../grower.js';
import { search } from '../frame.js';
import { fromSquare, Local, rectFlat, rectFree, startDistrict } from '../town.js';
import { pave } from '../route.js';
function sea(town, x, z) {
    const { g } = town;
    return g.inMap(x, z) && g.h(x, z) === 0 && !g.world.blocks.has(key(x, 0, z)) && !g.claimed(x, z, CLAIM.keep) && !town.site.river[columnIndex(x, z)];
}
function seaBlockBeside(g, x, z) {
    for (const [dx, dz] of [
        [
            1,
            0
        ],
        [
            -1,
            0
        ],
        [
            0,
            1
        ],
        [
            0,
            -1
        ]
    ])if (g.inMap(x + dx, z + dz) && g.world.blocks.has(key(x + dx, 0, z + dz))) return true;
    return false;
}
function shore(g, x, z) {
    return g.inMap(x, z) && g.h(x, z) === 1 && g.free(x, z) && !g.groundTaken(x, z);
}
function dryOf(town, f, u0, v0, u1, v1) {
    for(let v = v0 - 2; v <= v1 + 2; v++){
        for(let u = u0 - 2; u <= u1 + 2; u++){
            const x = f.x(u, v), z = f.z(u, v);
            if (town.g.inMap(x, z) && town.site.river[columnIndex(x, z)]) return false;
        }
    }
    return true;
}
function laneOut(town, f, u, v) {
    for(let k = v;; k++){
        const x = f.x(u, k), z = f.z(u, k);
        if (!town.g.inMap(x, z)) return true;
        if (!sea(town, x, z)) return false;
    }
}
function anchorOf(town) {
    const h = town.districts.find((d)=>d.name === 'harbour');
    if (h) return [
        h.x,
        h.z
    ];
    return town.square ? [
        town.square.x,
        town.square.z
    ] : [
        town.site.centre[0],
        town.site.centre[1]
    ];
}
export function buildPort(town, name, opts) {
    const { g } = town;
    const anchor = anchorOf(town);
    for (const len of opts.lens){
        for (const depth of opts.depths){
            const found = search(g, `${name}-${len}-${depth}`, (f)=>{
                let gaps = 0;
                for(let u = 0; u < len; u++){
                    const x = f.x(u, 0), z = f.z(u, 0);
                    if (shore(g, x, z)) {
                        gaps++;
                        continue;
                    }
                    if (!sea(town, x, z)) return null;
                    const bx = f.x(u, -1), bz = f.z(u, -1);
                    if (!g.inMap(bx, bz) || g.h(bx, bz) !== 1 || !g.free(bx, bz)) return null;
                }
                if (gaps * 2 > len) return null;
                for(let v = 1; v <= depth + 2; v++)for(let u = 0; u < len; u++)if (!sea(town, f.x(u, v), f.z(u, v))) return null;
                for(let v = depth; v <= depth + 2; v++)for (const u of [
                    -1,
                    len
                ])if (!sea(town, f.x(u, v), f.z(u, v))) return null;
                for(let v = 0; v <= depth; v++){
                    for (const u of [
                        -1,
                        len
                    ]){
                        const x = f.x(u, v), z = f.z(u, v);
                        if (!g.inMap(x, z) || g.world.blocks.has(key(x, 0, z)) || g.h(x, z) === 0 && seaBlockBeside(g, x, z)) return null;
                    }
                }
                for(let u = 0; u < len; u++)if (seaBlockBeside(g, f.x(u, depth), f.z(u, depth))) return null;
                if (opts.lineUp) {
                    const clear = (u0, u1)=>{
                        for(let v = depth; v <= depth + 2; v++)for(let u = u0; u <= u1; u++)if (!sea(town, f.x(u, v), f.z(u, v))) return false;
                        return true;
                    };
                    if (!clear(len, len + opts.lineUp) && !clear(-1 - opts.lineUp, -1)) return null;
                }
                for (const u of [
                    1,
                    len >> 1,
                    len - 2
                ])if (!laneOut(town, f, u, depth + 3)) return null;
                const mid = [
                    f.x(len >> 1, 0),
                    f.z(len >> 1, 0)
                ];
                const sq = fromSquare(town, mid[0], mid[1]);
                if (opts.reach !== undefined && sq > opts.reach) return null;
                const d = Math.abs(mid[0] - anchor[0]) + Math.abs(mid[1] - anchor[1]);
                return {
                    score: Math.abs(d - 9) * 0.5 + sq * 0.15 + gaps,
                    data: null
                };
            });
            if (!found) continue;
            const f = found.frame;
            const L = new Local(g, f);
            const d = startDistrict(town, name, f.x(len >> 1, 0), f.z(len >> 1, 0));
            for(let u = -1; u <= len; u++){
                const land0 = g.h(f.x(u, 0), f.z(u, 0)) > 0;
                if (u >= 0 && u < len && land0) pave(g, f.x(u, 0), f.z(u, 0));
                if (g.h(f.x(u, -1), f.z(u, -1)) > 0 && g.free(f.x(u, -1), f.z(u, -1))) pave(g, f.x(u, -1), f.z(u, -1));
            }
            L.claim(0, -1, len - 1, depth, CLAIM.built);
            L.claim(-1, depth + 1, len, depth + 2, CLAIM.keep);
            for(let v = 0; v < depth; v++)for(let u = 0; u < len; u++)if (g.h(f.x(u, v), f.z(u, v)) === 0) L.put('dock', u, 0, v, 'auto');
            let stores = 0;
            for(let u = 0; u + 2 < len && stores < opts.stores; u += 4){
                if (!rectFree(g, f, u, -3, u + 2, -2) || rectFlat(g, f, u, -3, u + 2, -2) < 0) continue;
                if (g.h(f.x(u, -1), f.z(u, -1)) !== rectFlat(g, f, u, -3, u + 2, -2) || !dryOf(town, f, u, -3, u + 2, -2)) continue;
                L.claim(u, -3, u + 2, -2, CLAIM.built);
                L.house(u, -3, u + 2, -2, 2, `${name}-store${u}`);
                stores++;
            }
            for(let u = 0; u < len; u++){
                const v = g.h(f.x(u, 0), f.z(u, 0)) > 0 ? 0 : -1;
                if (g.h(f.x(u, v), f.z(u, v)) > 0) L.way(d, u, v);
            }
            d.anyWay = true;
            return true;
        }
    }
    return false;
}
export function buildShipyard(town, name, lens = [
    8,
    7,
    6
]) {
    const { g } = town;
    const anchor = anchorOf(town);
    for (const len of lens){
        const found = search(g, `${name}-${len}`, (f)=>{
            for(let u = 0; u <= 2; u++)if (!shore(g, f.x(u, 0), f.z(u, 0))) return null;
            for(let u = -1; u <= 3; u++){
                const x = f.x(u, -1), z = f.z(u, -1);
                if (!g.inMap(x, z) || g.h(x, z) === 0 || !g.free(x, z)) return null;
            }
            if (!rectFree(g, f, 0, -3, 2, -2) || rectFlat(g, f, 0, -3, 2, -2) < 1) return null;
            if (g.h(f.x(1, -1), f.z(1, -1)) !== rectFlat(g, f, 0, -3, 2, -2) || !dryOf(town, f, 0, -3, 2, -2)) return null;
            for(let v = 1; v <= len + 2; v++)for(let u = -1; u <= 3; u++)if (!sea(town, f.x(u, v), f.z(u, v))) return null;
            for(let v = 1; v <= len + 2; v++)for (const u of [
                -1,
                3
            ])if (seaBlockBeside(g, f.x(u, v), f.z(u, v))) return null;
            for(let u = 0; u <= 2; u++)if (seaBlockBeside(g, f.x(u, len + 1), f.z(u, len + 1))) return null;
            if (!laneOut(town, f, 1, len + 3)) return null;
            const d = Math.abs(f.x(1, 0) - anchor[0]) + Math.abs(f.z(1, 0) - anchor[1]);
            if (d < 4) return null;
            return {
                score: d + fromSquare(town, f.x(1, 0), f.z(1, 0)) * 0.1,
                data: null
            };
        });
        if (!found) continue;
        const f = found.frame;
        const L = new Local(g, f);
        const d = startDistrict(town, name, f.x(1, 0), f.z(1, 0));
        for(let u = -1; u <= 3; u++)pave(g, f.x(u, -1), f.z(u, -1));
        for(let u = 0; u <= 2; u++)pave(g, f.x(u, 0), f.z(u, 0));
        L.claim(-1, -3, 3, len + 1, CLAIM.built);
        L.claim(-1, len + 2, 3, len + 3, CLAIM.keep);
        for(let v = 1; v <= len; v++)for(let u = 0; u <= 2; u++)L.put('dock', u, 0, v, 'auto');
        L.house(0, -3, 2, -2, 2, `${name}-shed`);
        L.way(d, 1, -1);
        return true;
    }
    return false;
}
