import { CLAIM } from '../grower.js';
import { search } from '../frame.js';
import { fits, rectFlat, rectFree, startDistrict, Local } from '../town.js';
import { pave } from '../route.js';
import { SIZE_X } from '../../core/grid.js';
export const SIZES = [
    {
        pw: 7,
        pd: 7,
        fw: 17,
        fd: 7
    },
    {
        pw: 7,
        pd: 6,
        fw: 15,
        fd: 6
    },
    {
        pw: 5,
        pd: 5,
        fw: 13,
        fd: 6
    },
    {
        pw: 5,
        pd: 4,
        fw: 9,
        fd: 5,
        compact: true
    }
];
export function forumFootprint(size) {
    return {
        w: size.fw,
        d: size.pd + 2 + size.fd + (size.compact ? 1 : 0)
    };
}
export let lastForumForm = null;
export function buildForum(town, sizes = SIZES) {
    const { g, site } = town;
    lastForumForm = null;
    for (const size of sizes){
        const { pw, pd, fw, fd } = size;
        const p0 = 4;
        const s0 = p0 + pd;
        const f0 = s0 + 2;
        const f1 = f0 + fd - 1;
        const last = size.compact ? f1 + 1 : f1;
        const found = search(g, `forum${pw}${pd}${fw}`, (f)=>{
            if (!fits(g, f, 0, p0, fw - 1, last)) return null;
            const h = rectFlat(g, f, 0, p0, fw - 1, last);
            if (h < 0) return null;
            const cx = f.x(fw / 2, f0), cz = f.z(fw / 2, f0);
            const water = site.waterDist[Math.round(cx) + Math.round(cz) * SIZE_X];
            if (water < 3) return null;
            const d = Math.abs(cx - site.centre[0]) + Math.abs(cz - site.centre[1]);
            let extras = 0;
            if (rectFree(g, f, -4, f0, -1, f1) && rectFlat(g, f, -4, f0, -1, f1) === h) extras += 6;
            if (rectFree(g, f, fw, f0, fw + 2, f1) && rectFlat(g, f, fw, f0, fw + 2, f1) === h) extras += 5;
            if (rectFree(g, f, 0, f1 + 1, fw - 1, f1 + 3)) extras += 4;
            const facing = f.r === 0 || f.r === 3 ? -12 : 0;
            return {
                score: d * 0.6 - extras + (h > 2 ? 3 : 0) - pw + facing,
                data: h
            };
        });
        if (!found) continue;
        composeForum(town, found.frame, found.data, size);
        lastForumForm = size.compact ? 'compact' : `${fw}×${fd}`;
        return true;
    }
    return false;
}
function composeForum(town, f, h, size) {
    const { g } = town;
    const { pw, pd, fw, fd } = size;
    const F = new Local(g, f);
    const c = Math.floor(fw / 2);
    const p0 = 4, s0 = p0 + pd, f0 = s0 + 2, f1 = f0 + fd - 1;
    const pu0 = c - Math.floor(pw / 2), pu1 = pu0 + pw - 1;
    town.square = {
        x: f.x(c, f0 + 1),
        z: f.z(c, f0 + 1),
        h
    };
    const d = startDistrict(town, 'square', town.square.x, town.square.z);
    F.claim(0, p0, fw - 1, size.compact ? f1 + 1 : f1, CLAIM.built);
    const stone = F.color('marble', [
        [
            pu0,
            h,
            p0
        ]
    ], 'podium');
    const tint = (n)=>(stone + n) % 8;
    for(let v = f0; v <= f1; v++)for(let u = 0; u < fw; u++)F.floor('plaza', u, v, h);
    const strip = (u0, u1)=>{
        for(let v = p0; v < f0; v++)for(let u = u0; u <= u1; u++)if (u >= 0 && u < fw) F.floor('plaza', u, v, h);
    };
    strip(pu0 - 3, pu0 - 1);
    strip(pu1 + 1, pu1 + 3);
    for (const [u, v] of [
        [
            0,
            f1 + 1
        ],
        [
            fw - 1,
            f1 + 1
        ],
        [
            pu0 - 3,
            p0 - 1
        ],
        [
            pu1 + 3,
            p0 - 1
        ]
    ]){
        if (pave(g, f.x(u, v), f.z(u, v))) F.way(d, u, v);
    }
    for(let v = p0; v < s0; v++)for(let u = pu0; u <= pu1; u++)F.stack('marble', u, v, 3, stone);
    for(let u = pu0 + 1; u <= pu1 - 1; u++){
        F.stack('marble', u, s0, 2, stone);
        F.stack('marble', u, s0 + 1, 1, stone);
    }
    const tu0 = c - 1, tu1 = c + 1;
    const tv0 = p0 + 1, tv1 = s0 - 1 - (pd >= 7 ? 1 : 0);
    const top = h + 3;
    for(let v = tv0; v <= tv1; v += 2)for (const u of [
        tu0,
        tu1
    ]){
        F.put('pillar', u, top, v, 0);
        F.put('pillar', u, top + 1, v, 0);
    }
    if ((tv1 - tv0) % 2 === 1) for (const u of [
        tu0,
        tu1
    ]){
        F.put('pillar', u, top, tv1, 0);
        F.put('pillar', u, top + 1, tv1, 0);
    }
    for(let v = tv0; v <= tv1; v++)for(let u = tu0; u <= tu1; u++)F.put('marble', u, top + 2, v, tint(2));
    F.stack('marble', c, f0 + Math.floor(fd / 2) + 1, 5, tint(4));
    for (const u of [
        pu0,
        pu1
    ])F.put('marble', u, h, f0, tint(6));
    if (!town.pumps) F.put('fountain', fw - 3, h, f0 + 2);
    F.put('stall', 2, h, f1);
    F.put('stall', fw - 3, h, f1);
    for (const u of [
        1,
        fw - 2
    ])F.put('tree', u, h, f0, 0);
    const bu = 2, bv = f0 + 2;
    if (fd >= 6) {
        for (const [u, v] of [
            [
                bu,
                bv
            ],
            [
                bu + 1,
                bv
            ],
            [
                bu,
                bv + 1
            ],
            [
                bu + 1,
                bv + 1
            ]
        ]){
            F.put('pillar', u, h, v, 0);
            F.put('pillar', u, h + 1, v, 0);
        }
        for (const [u, v] of [
            [
                bu,
                bv
            ],
            [
                bu + 1,
                bv
            ],
            [
                bu,
                bv + 1
            ],
            [
                bu + 1,
                bv + 1
            ]
        ])F.put('marble', u, h + 2, v, tint(5));
    }
    if (rectFree(g, f, fw, f0, fw + 2, f1) && rectFlat(g, f, fw, f0, fw + 2, f1) === h) {
        F.claim(fw, f0, fw + 2, f1, CLAIM.built);
        for(let v = f0; v <= f1; v++)F.stack('pillar', fw + 1, v, 2, 0);
        for(let v = f0; v <= f1; v++)for (const u of [
            fw + 1,
            fw + 2
        ])F.put('marble', u, h + 2, v, tint(3));
    }
    if (rectFree(g, f, -4, f0, -1, f1) && rectFlat(g, f, -4, f0, -1, f1) === h && fd >= 6) {
        F.claim(-4, f0, -1, f1, CLAIM.built);
        const r0 = f0 + 1, r1 = f1 - 1;
        for(let tier = 1; tier <= 4; tier++)for(let v = r0; v <= r1; v++)F.stack('marble', -tier, v, tier, tint(1));
        for(let tier = 1; tier <= 3; tier++)for (const v of [
            f0,
            f1
        ])F.stack('marble', -tier, v, tier, tint(1));
    }
    if (rectFree(g, f, pu0 + 1, 0, pu1 - 1, 2) && rectFlat(g, f, pu0 + 1, 0, pu1 - 1, 2) === h) {
        F.claim(pu0 + 1, 0, pu1 - 1, 2, CLAIM.built);
        for(let v = 0; v <= 2; v++)for(let u = pu0 + 1; u <= pu1 - 1; u++)F.stack('marble', u, v, 2, tint(7));
    }
    if (size.compact) {
        const color = tint(3);
        for(let u = 1; u <= fw - 2; u++)F.stack('pillar', u, f1 + 1, 2, 0);
        for(let u = 1; u <= fw - 2; u++)F.put('marble', u, h + 2, f1 + 1, color);
    }
    if (!size.compact && rectFree(g, f, 0, f1 + 1, fw - 1, f1 + 3)) {
        const hall = Math.max(2, Math.floor(fw / 4));
        if (rectFlat(g, f, c - hall - 1, f1 + 1, c - 2, f1 + 2) === h) F.house(c - hall - 1, f1 + 1, c - 2, f1 + 2, 2, 'forum-hall');
        if (rectFlat(g, f, c + 2, f1 + 1, c + 4, f1 + 2) === h) F.house(c + 2, f1 + 1, c + 4, f1 + 2, 2, 'forum-inn');
        F.claim(c - hall - 1, f1 + 1, c + 4, f1 + 2, CLAIM.built);
        for(let u = 0; u < fw; u++)if (u < c - hall - 1 || u > c - 2 && u < c + 2 || u > c + 4) pave(g, f.x(u, f1 + 1), f.z(u, f1 + 1));
    }
    if (g.free(f.x(fw, f0 - 1), f.z(fw, f0 - 1)) && g.h(f.x(fw, f0 - 1), f.z(fw, f0 - 1)) === h) {
        F.stack('tower', fw, f0 - 1, 5, F.color('tower', [
            [
                fw,
                h,
                f0 - 1
            ]
        ], 'forum-clock'));
        F.mark(fw, f0 - 1, CLAIM.built);
    }
}
