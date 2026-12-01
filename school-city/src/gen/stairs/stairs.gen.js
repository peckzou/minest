import { above, below, CELL_H, DIR4, keyX, keyY, keyZ, neighbor, NO_CELL, opposite, turn } from '../../core/grid.js';
import { frame, identity, scaling } from '../../core/mat4.js';
import { hash } from '../../core/rand.js';
import { defineGenerator, placeFeatures } from '../api.js';
import { MeshBuilder, PATTERN } from '../mesh.js';
import { drawSpan } from '../../parts/ground/edge-draw.js';
import { mixColor, rngOf } from '../../parts/ground/kit.js';
import { firm, ROLE_OF_RAIL } from '../../rules/joinery/edges-lib.js';
import { FENCE, STAIRS } from '../../style/edges.js';
import { PALETTE, rampColor } from '../../style/palette.js';
const TOP_LIFT = 0.004;
export default defineGenerator({
    kind: 'stairs',
    build (s, plan, parts) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: s.id
        });
        const mine = new Set(s.cells);
        const stone = rampColor('stairs', s.color);
        const light = mixColor(stone, PALETTE.white, 0.6);
        const landings = new Set();
        const rails = new Map();
        for (const f of plan.featuresByStructure.get(s.id) ?? []){
            if (f.cell === undefined || !mine.has(f.cell)) continue;
            if (f.type === 'stair-landing') landings.add(f.cell);
            else if (f.type === 'railing' && f.dir !== undefined) rails.set(`${f.cell}:${f.dir}`, f);
        }
        const sideOf = (cell, d)=>{
            const n = neighbor(cell, d);
            if (n !== NO_CELL && mine.has(n)) return 'merged';
            return firm(plan, n) ? 'wall' : 'open';
        };
        const n = Math.max(2, Math.round(STAIRS.steps));
        const riser = CELL_H / n;
        for (const cell of s.cells){
            const rot = plan.world.blocks.get(cell)?.rot ?? 0;
            const [dx, dz] = DIR4[rot];
            const local = frame([
                keyX(cell) + 0.5,
                keyY(cell) * CELL_H,
                keyZ(cell) + 0.5
            ], [
                -dz,
                0,
                dx
            ], [
                0,
                1,
                0
            ], [
                -dx,
                0,
                -dz
            ]);
            const ahead = neighbor(cell, rot);
            const solidAhead = firm(plan, ahead);
            const back = neighbor(cell, opposite(rot));
            const before = back === NO_CELL ? NO_CELL : below(back);
            const pred = before !== NO_CELL && mine.has(before) ? before : NO_CELL;
            const up = ahead === NO_CELL ? NO_CELL : above(ahead);
            const succ = up !== NO_CELL && mine.has(up) ? up : NO_CELL;
            const landing = landings.has(cell);
            const sides = [
                turn(rot, 3),
                turn(rot, 1)
            ];
            const state = sides.map((d)=>sideOf(cell, d));
            const edge = (i)=>state[i] === 'open' ? 0.5 - STAIRS.inset : 0.5;
            const tread = (i)=>state[i] === 'open' ? edge(i) - STAIRS.cheek : state[i] === 'wall' ? 0.5 + STAIRS.into : 0.5;
            const tr = rngOf(hash(s.seed, 'row', keyY(cell), rot % 2 === 1 ? keyX(cell) : keyZ(cell)));
            const tops = [], fronts = [], backs = [];
            const xl = -tread(0), xr = tread(1);
            const depths = [];
            for(let i = 0; i < n; i++)depths.push(landing ? i === 0 ? STAIRS.landing : (1 - STAIRS.landing) / (n - 1) : 1 / n);
            b.at(local, ()=>{
                let zf = 0.5, under = 0;
                for(let i = 0; i < n; i++){
                    const zb = i === n - 1 ? -0.5 : zf - depths[i];
                    const h = (i + 1) * riser + (i < n - 1 ? (tr('h', i) - 0.5) * 2 * STAIRS.uneven : TOP_LIFT);
                    const lip = Math.min(STAIRS.nosing, riser * 0.5);
                    const zr = zf, low = under;
                    b.with({
                        color: stone,
                        pattern: PATTERN.stone,
                        ink: 'steps'
                    }, ()=>b.quad([
                            xl,
                            low,
                            zr
                        ], [
                            xr,
                            low,
                            zr
                        ], [
                            xr,
                            h - lip,
                            zr
                        ], [
                            xl,
                            h - lip,
                            zr
                        ]));
                    const slab = tr('worn', i) < STAIRS.worn ? mixColor(light, PALETTE.stoneShade, 0.75) : light;
                    b.with({
                        color: slab,
                        pattern: PATTERN.none,
                        ink: 'nosing'
                    }, ()=>{
                        const zp = zr + STAIRS.proud * (0.8 + tr('p', i) * 0.4);
                        b.quad([
                            xl,
                            h,
                            zp
                        ], [
                            xr,
                            h,
                            zp
                        ], [
                            xr,
                            h,
                            zb
                        ], [
                            xl,
                            h,
                            zb
                        ]);
                        b.quad([
                            xl,
                            h - lip,
                            zp
                        ], [
                            xr,
                            h - lip,
                            zp
                        ], [
                            xr,
                            h,
                            zp
                        ], [
                            xl,
                            h,
                            zp
                        ]);
                    });
                    tops.push(h);
                    fronts.push(zf);
                    backs.push(zb);
                    under = h;
                    zf = zb;
                }
                if (!solidAhead) {
                    b.with({
                        color: stone,
                        pattern: PATTERN.stone,
                        ink: 'steps'
                    }, ()=>b.quad([
                            xl,
                            0,
                            -0.5
                        ], [
                            xl,
                            CELL_H,
                            -0.5
                        ], [
                            xr,
                            CELL_H,
                            -0.5
                        ], [
                            xr,
                            0,
                            -0.5
                        ]));
                }
                for (const i of [
                    0,
                    1
                ]){
                    if (state[i] === 'wall') {
                        const xe = tread(i);
                        b.at(i === 1 ? identity() : scaling(-1, 1, 1), ()=>b.with({
                                color: stone,
                                pattern: PATTERN.stone,
                                ink: 'steps'
                            }, ()=>{
                                for(let k = 0; k < n; k++)b.quad([
                                    xe,
                                    0,
                                    fronts[k]
                                ], [
                                    xe,
                                    0,
                                    backs[k]
                                ], [
                                    xe,
                                    tops[k],
                                    backs[k]
                                ], [
                                    xe,
                                    tops[k],
                                    fronts[k]
                                ]);
                            }));
                        continue;
                    }
                    if (state[i] !== 'open') continue;
                    const side = sides[i];
                    const xo = edge(i), xi = tread(i), xc = (xo + xi) / 2;
                    const yf = riser + STAIRS.cheekRise, yb = yf + CELL_H;
                    const predOpen = pred !== NO_CELL && sideOf(pred, side) === 'open';
                    const succOpen = succ !== NO_CELL && sideOf(succ, side) === 'open';
                    const rail = rails.get(`${cell}:${side}`);
                    const style = rail ? ROLE_OF_RAIL[rail.variant ?? 'iron'] ?? 'iron-railing' : undefined;
                    const railH = FENCE.postHeight * STAIRS.rail;
                    const footNewel = !predOpen || landing;
                    const headNewel = !succOpen;
                    b.at(i === 1 ? identity() : scaling(-1, 1, 1), ()=>{
                        b.with({
                            color: stone,
                            pattern: PATTERN.stone,
                            ink: 'cheek'
                        }, ()=>{
                            b.quad([
                                xo,
                                0,
                                0.5
                            ], [
                                xo,
                                0,
                                -0.5
                            ], [
                                xo,
                                yb,
                                -0.5
                            ], [
                                xo,
                                yf,
                                0.5
                            ]);
                            b.quad([
                                xi,
                                0,
                                0.5
                            ], [
                                xi,
                                yf,
                                0.5
                            ], [
                                xi,
                                yb,
                                -0.5
                            ], [
                                xi,
                                0,
                                -0.5
                            ]);
                            b.quad([
                                xi,
                                yf,
                                0.5
                            ], [
                                xo,
                                yf,
                                0.5
                            ], [
                                xo,
                                yb,
                                -0.5
                            ], [
                                xi,
                                yb,
                                -0.5
                            ]);
                            if (!solidAhead && !headNewel) b.quad([
                                xi,
                                0,
                                -0.5
                            ], [
                                xi,
                                CELL_H,
                                -0.5
                            ], [
                                xo,
                                CELL_H,
                                -0.5
                            ], [
                                xo,
                                0,
                                -0.5
                            ]);
                        });
                        const w = STAIRS.newel / 2;
                        const newel = (zc, y0, y1)=>{
                            b.with({
                                color: stone,
                                pattern: PATTERN.stone,
                                ink: 'newel'
                            }, ()=>b.box([
                                    xc - w,
                                    y0,
                                    zc - w
                                ], [
                                    xc + w,
                                    y1,
                                    zc + w
                                ], {
                                    skip: [
                                        'bottom',
                                        'top'
                                    ]
                                }));
                            b.with({
                                color: PALETTE.stoneShade,
                                pattern: PATTERN.none,
                                ink: 'newelcap'
                            }, ()=>b.box([
                                    xc - w - 0.02,
                                    y1,
                                    zc - w - 0.02
                                ], [
                                    xc + w + 0.02,
                                    y1 + 0.04,
                                    zc + w + 0.02
                                ], {
                                    skip: [
                                        'bottom'
                                    ]
                                }));
                        };
                        if (footNewel) newel(0.5 - w + TOP_LIFT, 0, yf + (style ? railH : STAIRS.newelRise));
                        if (headNewel) newel(-0.5 + w - TOP_LIFT, solidAhead ? CELL_H : 0, yb + (style ? railH : STAIRS.newelRise * 0.5));
                        if (style) {
                            const posts = [];
                            const predRailed = pred !== NO_CELL && rails.has(`${pred}:${side}`);
                            if (!footNewel && !predRailed) posts.push(0);
                            if (!headNewel) posts.push(1);
                            b.with({
                                ink: 'rail'
                            }, ()=>b.at(frame([
                                    xc,
                                    yf,
                                    0.5
                                ], [
                                    0,
                                    0,
                                    -1
                                ], [
                                    0,
                                    1,
                                    0
                                ], [
                                    1,
                                    0,
                                    0
                                ]), ()=>drawSpan(b, style, {
                                        length: 1,
                                        rise: CELL_H,
                                        scale: STAIRS.rail,
                                        posts,
                                        clear: [
                                            0,
                                            1
                                        ],
                                        phase: 0,
                                        stone,
                                        r: rngOf(hash(s.seed, 'rail', cell, side))
                                    })));
                        }
                    });
                }
            });
        }
        placeFeatures(b, anchors, s, plan, parts, (f)=>f.type === 'stair-landing' || f.type === 'railing' && f.cell !== undefined && mine.has(f.cell) ? null : undefined);
        return {
            mesh: b.build(),
            anchors
        };
    }
});
