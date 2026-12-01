import { DIR4, keyX, keyY, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { definePart } from '../../gen/api.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { mixColor } from '../../style/houses.js';
import { PALETTE } from '../../style/palette.js';
import { terraceGrass } from '../../style/terrain.js';
const N = 6;
export default definePart({
    feature: 'trail',
    build (item, ctx) {
        const cell = item.cell ?? 0;
        const b = new MeshBuilder({
            ink: 'terrain'
        });
        b.setInk(`ground${keyY(cell)}`).setPattern(PATTERN.dirt);
        const seed = ctx.structure?.seed ?? ctx.seed;
        const dir = item.dir ?? 2;
        const [ax, az] = DIR4[dir];
        const mine = new Set();
        for (const f of ctx.plan.featuresByStructure.get(item.structure) ?? [])if (f.type === 'trail' && f.dir === dir && f.cell !== undefined) mine.add(f.cell);
        let before = 0, after = 0;
        for(let c = neighbor(cell, opposite(dir)); c !== NO_CELL && mine.has(c); c = neighbor(c, opposite(dir)))before++;
        for(let c = neighbor(cell, dir); c !== NO_CELL && mine.has(c); c = neighbor(c, dir))after++;
        const total = before + 1 + after;
        const grass = terraceGrass(keyY(cell));
        const hex = (c)=>`#${c.map((v)=>v.toString(16).padStart(2, '0')).join('')}`;
        const worn = mixColor(PALETTE.dirt, hex(grass), 0.12);
        const soft = mixColor(PALETTE.dirt, hex(grass), 0.62);
        const faint = mixColor(PALETTE.dirt, hex(grass), 0.86);
        const blend = (c, d, t)=>[
                0,
                1,
                2
            ].map((i)=>Math.round(c[i] + (d[i] - c[i]) * t));
        const bend = (rand(seed, 'trail-bend') < 0.5 ? -1 : 1) * (0.05 + rand(seed, 'trail-bend-amp') * 0.05);
        const cross = ax !== 0 ? keyZ(cell) : keyX(cell);
        const along0 = (ax !== 0 ? keyX(cell) : keyZ(cell)) * N;
        const sign = ax + az;
        const at = (i)=>{
            const u = before + i / N;
            const g = along0 + (sign > 0 ? i : N - i);
            const wide = 0.125 + 0.075 * (0.5 + 0.5 * Math.sin(g * 0.9 + rand(seed, 'trail-wave', cross) * 6.28));
            const end = Math.min(1, 0.45 + u * 1.6, 0.3 + (total - u) * 1.5);
            const rag = (side)=>(rand(seed, 'trail-rag', g, cross, side) - 0.5) * 0.05;
            return {
                mid: bend * Math.sin(Math.PI * u / total),
                l: wide * end + rag(0),
                r: wide * end + rag(1),
                fade: Math.max(0, Math.min(1, 1 - Math.min(u * 2.2, (total - u) * 2.2)))
            };
        };
        const y = 0.005;
        const P = (s, lat)=>[
                ax * s + az * lat,
                y,
                az * s - ax * lat
            ];
        const quad = (p, q, r, t, colors)=>{
            const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
            if (up > 0) b.quad(p, q, r, t, {
                colors
            });
            else b.quad(t, r, q, p, {
                colors: [
                    colors[3],
                    colors[2],
                    colors[1],
                    colors[0]
                ]
            });
        };
        for(let i = 0; i < N; i++){
            const a = at(i), c = at(i + 1);
            const s0 = -0.5 + i / N, s1 = -0.5 + (i + 1) / N;
            const core0 = blend(worn, soft, a.fade), core1 = blend(worn, soft, c.fade);
            const edge0 = blend(soft, faint, a.fade), edge1 = blend(soft, faint, c.fade);
            quad(P(s0, a.mid + a.l), P(s1, c.mid + c.l), P(s1, c.mid + c.l * 0.5), P(s0, a.mid + a.l * 0.5), [
                edge0,
                edge1,
                core1,
                core0
            ]);
            quad(P(s0, a.mid + a.l * 0.5), P(s1, c.mid + c.l * 0.5), P(s1, c.mid - c.r * 0.5), P(s0, a.mid - a.r * 0.5), [
                core0,
                core1,
                core1,
                core0
            ]);
            quad(P(s0, a.mid - a.r * 0.5), P(s1, c.mid - c.r * 0.5), P(s1, c.mid - c.r), P(s0, a.mid - a.r), [
                core0,
                core1,
                edge1,
                edge0
            ]);
        }
        return {
            mesh: b.build()
        };
    }
});
