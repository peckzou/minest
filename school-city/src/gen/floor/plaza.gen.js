import { CELL_H, keyX, keyY, keyZ, neighbor } from '../../core/grid.js';
import { defineGenerator, placeFeatures } from '../api.js';
import { MeshBuilder, PATTERN } from '../mesh.js';
import { FLOOR } from '../../style/ground.js';
import { PALETTE } from '../../style/palette.js';
import { cellSlab, DIRS, fan, SIDE, upTri } from './sheet.js';
function ring(b, cx, cz, r0, r1, y, seg) {
    for(let i = 0; i < seg; i++){
        const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
        const p = (r, a)=>[
                cx + Math.cos(a) * r,
                y,
                cz + Math.sin(a) * r
            ];
        upTri(b, p(r0, a0), p(r1, a0), p(r1, a1));
        upTri(b, p(r0, a0), p(r1, a1), p(r0, a1));
    }
}
function motif(b, f, y) {
    const size = f.params?.size ?? 5;
    const cell = f.cell;
    const even = size % 2 === 0;
    const cx = keyX(cell) + (even ? 1 : 0.5), cz = keyZ(cell) + (even ? 1 : 0.5);
    const R = Math.min(size * 0.34, 2.4);
    const seg = 32;
    const course = Math.min(0.1, R * 0.05);
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.none
    }, ()=>ring(b, cx, cz, R * 0.8, R, y, seg));
    b.with({
        color: PALETTE.plaza,
        pattern: PATTERN.none
    }, ()=>{
        const joints = 16, half = 0.012 / R;
        for(let i = 0; i < joints; i++){
            const a = (i + 0.5) / joints * Math.PI * 2;
            const p = (r, t)=>[
                    cx + Math.cos(t) * r,
                    y + 0.001,
                    cz + Math.sin(t) * r
                ];
            upTri(b, p(R * 0.8, a - half), p(R, a - half), p(R, a + half));
            upTri(b, p(R * 0.8, a - half), p(R, a + half), p(R * 0.8, a + half));
        }
    });
    b.with({
        color: PALETTE.brick,
        pattern: PATTERN.none
    }, ()=>ring(b, cx, cz, R * 0.8 - course, R * 0.8, y, seg));
    b.with({
        color: PALETTE.plaza,
        pattern: PATTERN.paving
    }, ()=>ring(b, cx, cz, R * 0.42, R * 0.8 - course, y, seg));
    b.with({
        color: PALETTE.stoneShade,
        pattern: PATTERN.none
    }, ()=>ring(b, cx, cz, R * 0.34, R * 0.42, y, seg));
    b.with({
        color: PALETTE.plaza,
        pattern: PATTERN.none
    }, ()=>{
        const disc = [];
        for(let i = 0; i < seg; i++)disc.push([
            cx + Math.cos(i / seg * Math.PI * 2) * R * 0.34,
            cz + Math.sin(i / seg * Math.PI * 2) * R * 0.34
        ]);
        fan(b, [
            cx,
            cz
        ], disc, y, true);
    });
    if (f.variant !== 'rings') {
        const yy = y + 0.002;
        for(let i = 0; i < 8; i++){
            const a = i / 8 * Math.PI * 2;
            const len = R * (i % 2 === 0 ? 0.76 : 0.5), half = R * 0.09;
            const tip = [
                cx + Math.cos(a) * len,
                yy,
                cz + Math.sin(a) * len
            ];
            const l = [
                cx + Math.cos(a + Math.PI / 2) * half,
                yy,
                cz + Math.sin(a + Math.PI / 2) * half
            ];
            const r = [
                cx - Math.cos(a + Math.PI / 2) * half,
                yy,
                cz - Math.sin(a + Math.PI / 2) * half
            ];
            b.with({
                color: PALETTE.white,
                pattern: PATTERN.none
            }, ()=>upTri(b, [
                    cx,
                    yy,
                    cz
                ], l, tip));
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.none
            }, ()=>upTri(b, [
                    cx,
                    yy,
                    cz
                ], tip, r));
        }
    }
}
export default defineGenerator({
    kind: 'plaza',
    build (s, plan, parts) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: s.id
        });
        const cells = new Set(s.cells);
        const features = plan.featuresByStructure.get(s.id) ?? [];
        const bordered = features.some((f)=>f.type === 'plaza-border');
        b.setInk('plaza');
        for (const cell of s.cells){
            const y0 = keyY(cell) * CELL_H, y1 = y0 + FLOOR.plazaLift;
            const inRegion = (d)=>cells.has(neighbor(cell, d));
            b.with({
                color: PALETTE.plaza,
                pattern: PATTERN.paving
            }, ()=>cellSlab(b, cell, inRegion, {
                    y0,
                    y1,
                    round: FLOOR.plazaRound
                }));
            if (!bordered) continue;
            const x = keyX(cell), z = keyZ(cell);
            const w = FLOOR.plazaBorder, e = 0.012, yy = y1 + 0.002;
            b.with({
                color: PALETTE.stoneShade,
                pattern: PATTERN.cobbles
            }, ()=>{
                for (const d of DIRS){
                    if (inRegion(d)) continue;
                    const [dx, dz] = SIDE[d];
                    const left = inRegion((d + 3) % 4) ? 0 : w + e, right = inRegion((d + 1) % 4) ? 0 : e;
                    const cx = x + 0.5, cz = z + 0.5;
                    const tx = -dz, tz = dx;
                    const p = (along, out)=>[
                            cx + tx * along + dx * out,
                            yy,
                            cz + tz * along + dz * out
                        ];
                    const a = -0.5 + left, c = 0.5 - right;
                    upTri(b, p(a, 0.5 - e), p(c, 0.5 - e), p(c, 0.5 - e - w));
                    upTri(b, p(a, 0.5 - e), p(c, 0.5 - e - w), p(a, 0.5 - e - w));
                }
                for(let k = 0; k < 4; k++){
                    const A = k, B = (k + 1) % 4;
                    if (!inRegion(A) || !inRegion(B) || cells.has(neighbor(neighbor(cell, A), B))) continue;
                    const [ax, az] = SIDE[A], [bx, bz] = SIDE[B];
                    const q = (u, v)=>[
                            x + 0.5 + ax * u + bx * v,
                            yy,
                            z + 0.5 + az * u + bz * v
                        ];
                    const lo = 0.5 - e - w;
                    upTri(b, q(lo, lo), q(0.5, lo), q(0.5, 0.5));
                    upTri(b, q(lo, lo), q(0.5, 0.5), q(lo, 0.5));
                }
            });
        }
        for (const f of features)if (f.type === 'plaza-motif' && f.cell !== undefined) motif(b, f, keyY(f.cell) * CELL_H + FLOOR.plazaLift + 0.002);
        placeFeatures(b, anchors, s, plan, parts, (f)=>f.type === 'floor-link' || f.type === 'plaza-border' || f.type === 'plaza-motif' ? null : undefined);
        return {
            mesh: b.build(),
            anchors
        };
    }
});
