import { CELL_H } from '../../core/grid.js';
import { definePart } from '../../gen/api.js';
import { SLOT_INSET } from '../../gen/frames.js';
import { PATTERN } from '../../gen/mesh.js';
import { PROP } from '../../style/dressing.js';
import { PALETTE } from '../../style/palette.js';
import { localTone, lump, mixColor, rngOf, vary } from './kit.js';
const INK_WALL = 61001, INK_COPING = 61002, INK_PIER = 61003;
const ARC = 4;
function endOutline(code, r, side, line) {
    const corner = side * 0.5;
    if (code === 0) return {
        pts: [
            {
                x: corner,
                z: line,
                nx: 0,
                nz: 1
            }
        ],
        pier: false
    };
    if (code === 1) return {
        pts: [
            {
                x: corner,
                z: line,
                nx: 0,
                nz: 1
            }
        ],
        pier: true
    };
    const out = code === 2 || code === 4;
    const full = code === 4 || code === 5;
    const sweep = (full ? 1 : 0.5) * (Math.PI / 2);
    const cx = corner - side * r, cz = out ? line - r : line + r;
    const pts = [];
    for(let i = ARC; i >= 0; i--){
        const phi = i / ARC * sweep;
        if (out) {
            pts.push({
                x: cx + side * r * Math.sin(phi),
                z: cz + r * Math.cos(phi),
                nx: side * Math.sin(phi),
                nz: Math.cos(phi)
            });
        } else {
            pts.push({
                x: cx + side * r * Math.sin(phi),
                z: cz - r * Math.cos(phi),
                nx: -side * Math.sin(phi),
                nz: Math.cos(phi)
            });
        }
    }
    return {
        pts,
        pier: full
    };
}
function pier(b, p, h, proud) {
    const w = 0.085, d = proud + 0.035, back = 0.05;
    const tx = p.nz, tz = -p.nx;
    const at = (t, n, y)=>[
            p.x + tx * t + p.nx * n,
            y,
            p.z + tz * t + p.nz * n
        ];
    const box = (t0, t1, n0, n1, y0, y1)=>{
        b.quad(at(t0, n1, y0), at(t1, n1, y0), at(t1, n1, y1), at(t0, n1, y1));
        b.quad(at(t1, n1, y0), at(t1, n0, y0), at(t1, n0, y1), at(t1, n1, y1));
        b.quad(at(t0, n0, y0), at(t0, n1, y0), at(t0, n1, y1), at(t0, n0, y1));
        b.quad(at(t1, n0, y0), at(t0, n0, y0), at(t0, n0, y1), at(t1, n0, y1));
        b.quad(at(t0, n1, y1), at(t1, n1, y1), at(t1, n0, y1), at(t0, n0, y1));
    };
    box(-w, w, -back, d, 0, h + 0.07);
    box(-w - 0.02, w + 0.02, -back - 0.02, d + 0.02, h + 0.07, h + 0.11);
}
export default definePart({
    prop: 'retaining-wall',
    build (item, ctx) {
        const b = ctx.mesh();
        const p = item.params ?? {};
        const r = rngOf(ctx.seed ^ (p.look ?? 0) * 9176);
        const h = Math.max(1, p.height ?? 1) * CELL_H;
        const line = -(0.5 - SLOT_INSET);
        const proud = PROP.wallProud, cop = PROP.wallCoping, lip = PROP.wallCopingOut, back = PROP.wallBack;
        const a = endOutline(p.from ?? 0, Math.min(0.5, p.r0 ?? 0.1), -1, line);
        const z = endOutline(p.to ?? 0, Math.min(0.5, p.r1 ?? 0.1), 1, line);
        const spine = [
            ...a.pts,
            {
                x: 0,
                z: line,
                nx: 0,
                nz: 1
            },
            ...[
                ...z.pts
            ].reverse()
        ];
        const stone = vary(PALETTE.stoneShade, 0.5 + (r('tone') - 0.5) * 0.3);
        const at = (q, n, y)=>[
                q.x + q.nx * n,
                y,
                q.z + q.nz * n
            ];
        const nrm = (q)=>[
                q.nx,
                0,
                q.nz
            ];
        b.setColor(stone).setPattern(PATTERN.stone).setInkId(INK_WALL);
        for(let i = 0; i + 1 < spine.length; i++){
            const s = spine[i], e = spine[i + 1];
            b.quad(at(s, proud, 0), at(e, proud, 0), at(e, proud, h), at(s, proud, h), {
                normals: [
                    nrm(s),
                    nrm(e),
                    nrm(e),
                    nrm(s)
                ]
            });
        }
        b.setColor(PALETTE.stone).setPattern(PATTERN.none).setInkId(INK_COPING);
        for(let i = 0; i + 1 < spine.length; i++){
            const s = spine[i], e = spine[i + 1];
            const up = [
                0,
                1,
                0
            ];
            b.quad(at(s, proud + lip, h + cop), at(e, proud + lip, h + cop), at(e, -back, h + cop), at(s, -back, h + cop), {
                normals: [
                    up,
                    up,
                    up,
                    up
                ]
            });
            b.quad(at(s, proud + lip, h), at(e, proud + lip, h), at(e, proud + lip, h + cop), at(s, proud + lip, h + cop), {
                normals: [
                    nrm(s),
                    nrm(e),
                    nrm(e),
                    nrm(s)
                ]
            });
            b.quad(at(e, proud, h), at(s, proud, h), at(s, proud + lip, h), at(e, proud + lip, h));
            const bs = [
                -s.nx,
                0,
                -s.nz
            ], be = [
                -e.nx,
                0,
                -e.nz
            ];
            b.quad(at(e, -back, h), at(s, -back, h), at(s, -back, h + cop), at(e, -back, h + cop), {
                normals: [
                    be,
                    bs,
                    bs,
                    be
                ]
            });
        }
        b.setColor(PALETTE.stone).setPattern(PATTERN.stone).setInkId(INK_PIER);
        if (a.pier) pier(b, spine[0], h, proud);
        if (z.pier) pier(b, spine[spine.length - 1], h, proud);
        if (p.drain) {
            const x = (r('dx') - 0.5) * 0.4, y0 = 0.07, w = 0.035, hh = 0.07;
            b.setColor(PALETTE.metal).setPattern(PATTERN.none).setInkId(INK_WALL);
            const zf = line + proud + 0.004;
            b.quad([
                x - w,
                y0,
                zf
            ], [
                x + w,
                y0,
                zf
            ], [
                x + w,
                y0 + hh,
                zf
            ], [
                x - w,
                y0 + hh,
                zf
            ], {
                normals: [
                    [
                        0,
                        0,
                        1
                    ],
                    [
                        0,
                        0,
                        1
                    ],
                    [
                        0,
                        0,
                        1
                    ],
                    [
                        0,
                        0,
                        1
                    ]
                ]
            });
        }
        if (p.creeper) {
            const tone = localTone(p.face ?? 2);
            const x = (r('cx') - 0.5) * 0.5;
            const leaf = vary(PALETTE.bush, r('leaf'));
            const zf = line + proud + lip;
            b.with({
                pattern: PATTERN.leaves,
                ink: 'creeper',
                sway: 0.15
            }, ()=>{
                b.with({
                    color: leaf
                }, ()=>{
                    lump(b, x, h + cop + 0.01, zf - 0.06, 0.16, 0.07, 0.11, {
                        seg: 7,
                        rings: 4,
                        normal: tone.lit
                    });
                    lump(b, x + 0.03, h - 0.1, zf + 0.012, 0.13, 0.14, 0.05, {
                        seg: 7,
                        rings: 4,
                        normal: tone.lit
                    });
                });
                b.with({
                    color: mixColor(leaf, PALETTE.leafDark, 0.5)
                }, ()=>{
                    lump(b, x - 0.05, h - 0.26 - r('drop') * 0.12, zf + 0.008, 0.08, 0.13, 0.045, {
                        seg: 6,
                        rings: 4,
                        normal: tone.mid
                    });
                    if (r('more') < 0.5) lump(b, x + 0.12, h - 0.2, zf + 0.008, 0.06, 0.1, 0.04, {
                        seg: 6,
                        rings: 4,
                        normal: tone.mid
                    });
                });
            });
        }
        return {
            mesh: b.build()
        };
    }
});
