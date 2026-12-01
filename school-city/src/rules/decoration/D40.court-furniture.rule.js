import { DIR4, key, keyX, keyY, keyZ, neighbor, NO_CELL, opposite, CELL_H, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { courtPoint, fieldCourtOf, goalOf, hoopOf } from '../roles/field.lib.js';
import { clearways, cornerPos, edgePos } from './clearways.fact.js';
const RULE = 'D40.court-furniture';
function dirOf(c, du, dv) {
    const dx = c.ux * du + c.uz * dv, dz = c.uz * du - c.ux * dv;
    if (Math.abs(dx) >= Math.abs(dz)) return dx > 0 ? 1 : 3;
    return dz > 0 ? 2 : 0;
}
function standing(c, u, v) {
    const [x, z] = courtPoint(c, u, v);
    const level = Math.round((c.y - 0.015) / CELL_H);
    const cx = Math.min(c.rect.x0 + c.rect.w - 1, Math.max(c.rect.x0, Math.floor(x)));
    const cz = Math.min(c.rect.z0 + c.rect.d - 1, Math.max(c.rect.z0, Math.floor(z)));
    return {
        cell: key(cx, level, cz),
        dx: x - (cx + 0.5),
        dz: z - (cz + 0.5)
    };
}
export function courtPieces(c) {
    const out = [];
    if (c.role === 'basketball-court') {
        const h = hoopOf(c);
        for (const s of [
            -1,
            1
        ])out.push({
            type: 'court-hoop',
            ...standing(c, s * h.post, 0),
            pos: 'c',
            face: dirOf(c, -s, 0)
        });
    } else if (c.role === 'tennis-court') {
        out.push({
            type: 'court-net',
            ...standing(c, 0, 0),
            pos: 'c',
            face: dirOf(c, 1, 0),
            span: (c.hw + 0.03) * 2
        });
        if (c.rw >= 1.5) out.push({
            type: 'umpire-chair',
            ...standing(c, 0, -(c.rw - 0.07)),
            pos: 'c',
            face: dirOf(c, 0, 1)
        });
    } else if (c.role === 'football-pitch') {
        const g = goalOf(c);
        for (const s of [
            -1,
            1
        ])out.push({
            type: 'court-goal',
            ...standing(c, s * g.u, 0),
            pos: 'c',
            face: dirOf(c, -s, 0),
            span: g.half * 2,
            small: c.hw < 1.4
        });
    }
    return out;
}
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 601,
    about: 'Reads: field regions with a court (R-G03), clearways, houses, paths and plazas near them. Claims: the floor slot of each piece.',
    find ({ facts, plan }) {
        const clear = clearways(facts);
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'field') continue;
            const c = fieldCourtOf(plan, s, CELL_H);
            if (!c) continue;
            const own = new Set(s.cells);
            for (const p of courtPieces(c))out.push({
                anchor: p.cell,
                key: p.type + p.face,
                data: p
            });
            if (c.role === 'kickabout-green' || c.role === 'running-track') continue;
            const r = c.rect;
            const level = keyY(s.cells[0]);
            const along = c.along;
            const sides = along === 0 ? [
                0,
                2
            ] : [
                3,
                1
            ];
            const mid = along === 0 ? r.x0 + Math.floor((r.w - 1) / 2) : r.z0 + Math.floor((r.d - 1) / 2);
            bench: for (const d of sides){
                const [dx, dz] = DIR4[d];
                for (const m of [
                    mid,
                    mid + 1,
                    mid - 1
                ]){
                    const edge = along === 0 ? key(m, level, dz < 0 ? r.z0 : r.z0 + r.d - 1) : key(dx < 0 ? r.x0 : r.x0 + r.w - 1, level, m);
                    if (!own.has(edge)) continue;
                    const n = neighbor(edge, d);
                    if (n === NO_CELL || own.has(n) || facts.world.floors.has(n)) continue;
                    const pos = edgePos(opposite(d));
                    if (!clear.free(n, pos) || clear.walked(n, 'c')) continue;
                    out.push({
                        anchor: n,
                        key: `bench:${pos}`,
                        data: {
                            type: 'bench',
                            cell: n,
                            pos,
                            face: opposite(d)
                        }
                    });
                    break bench;
                }
            }
            if (!inTown(facts, s.cells)) continue;
            const corners = [
                [
                    r.x0 - 1,
                    r.z0 - 1,
                    2,
                    1
                ],
                [
                    r.x0 + r.w,
                    r.z0 + r.d,
                    0,
                    3
                ]
            ];
            for (const [x, z, a, b] of corners){
                const n = key(x, level, z);
                if (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z || own.has(n)) continue;
                const pos = cornerPos(a, b);
                if (!clear.free(n, pos) || !clear.headroom(n, pos)) continue;
                out.push({
                    anchor: n,
                    key: `lamp:${pos}`,
                    data: {
                        type: 'lamp',
                        cell: n,
                        pos,
                        face: a
                    }
                });
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.data.cell, c.data.pos)
        ],
    apply (c, out, ctx) {
        const p = c.data;
        const at = {
            cell: p.cell,
            pos: p.pos,
            face: p.face
        };
        switch(p.type){
            case 'court-hoop':
                out.prop({
                    type: 'court-hoop',
                    at,
                    params: {
                        dx: round(p.dx),
                        dz: round(p.dz)
                    }
                });
                break;
            case 'umpire-chair':
                out.prop({
                    type: 'umpire-chair',
                    at,
                    params: {
                        dx: round(p.dx),
                        dz: round(p.dz)
                    }
                });
                break;
            case 'court-net':
                out.prop({
                    type: 'court-net',
                    at,
                    params: {
                        dx: round(p.dx),
                        dz: round(p.dz),
                        span: round(p.span)
                    }
                });
                break;
            case 'court-goal':
                out.prop({
                    type: 'court-goal',
                    ...p.small ? {
                        variant: 'small'
                    } : {},
                    at,
                    params: {
                        dx: round(p.dx),
                        dz: round(p.dz),
                        span: round(p.span)
                    }
                });
                break;
            case 'bench':
                {
                    const bench = out.prop({
                        type: 'bench',
                        variant: 'wood',
                        at,
                        params: {
                            look: hash(ctx.seed, RULE, p.cell) % 1000
                        }
                    });
                    for (const n of [
                        0,
                        1
                    ])out.socket({
                        type: 'seat',
                        owner: bench,
                        name: `seat-${n}`,
                        cell: p.cell,
                        dir: p.face
                    });
                    break;
                }
            case 'lamp':
                {
                    const lamp = out.prop({
                        type: 'lamp',
                        variant: 'post',
                        at: {
                            cell: p.cell,
                            pos: p.pos
                        },
                        params: {
                            look: hash(ctx.seed, RULE, p.cell) % 1000
                        }
                    });
                    out.socket({
                        type: 'lamp-head',
                        owner: lamp,
                        cell: p.cell
                    });
                    break;
                }
        }
    }
});
const round = (v)=>Math.round(v * 1000) / 1000;
function inTown(facts, cells) {
    for (const c of cells){
        for(let dz = -2; dz <= 2; dz++){
            for(let dx = -2; dx <= 2; dx++){
                const x = keyX(c) + dx, z = keyZ(c) + dz;
                if (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z) continue;
                const f = facts.world.floors.get(key(x, keyY(c), z));
                if (f === 'path' || f === 'plaza') return true;
                if (facts.kinds.get(key(x, keyY(c), z)) === 'house') return true;
            }
        }
    }
    return false;
}
