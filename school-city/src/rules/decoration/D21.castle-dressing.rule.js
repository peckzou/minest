import { above, DIR4, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { DIRS, openWater } from '../../resolve/facts/lib.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { DEPTH } from '../../style/depth.js';
import { WALL } from '../../style/edges.js';
import { clearways, edgePos } from './clearways.fact.js';
import { lucky, townColor } from './lib.js';
const RULE = 'D21.castle-dressing';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 790,
    about: 'Reads: curtain-wall runs, keeps, gatehouse portcullis features, quay walls, clearways. Claims: the wall face of each banner or torch; the floor slot of a cannon.',
    find ({ facts, plan, seed }) {
        const out = [];
        const all = facades(facts);
        const info = structureInfo(facts);
        for (const s of facts.structures.values()){
            const role = plan.roles.get(s.id)?.role;
            if (s.kind === 'wall' && role === 'curtain-wall') {
                const mine = new Set(s.cells);
                for (const c of s.cells){
                    const alongX = mine.has(neighbor(c, 1)) && mine.has(neighbor(c, 3));
                    const alongZ = mine.has(neighbor(c, 0)) && mine.has(neighbor(c, 2));
                    if (alongX === alongZ) continue;
                    if ((alongX ? keyX(c) : keyZ(c)) % 3 !== 1) continue;
                    const d = alongX ? 2 : 1;
                    const n = neighbor(c, d);
                    if (n === NO_CELL || facts.kinds.has(n)) continue;
                    out.push({
                        anchor: c,
                        structure: s.id,
                        key: `banner${d}`,
                        data: {
                            what: 'banner',
                            wall: c,
                            dir: d,
                            back: 0.5 - WALL.curtainThick / 2
                        }
                    });
                }
            }
            if (s.kind === 'marble' && role === 'keep') {
                const top = info.get(s.id)?.maxY ?? 0;
                const sides = new Map();
                for (const f of all.byStructure.get(s.id) ?? []){
                    if (keyY(f.cell) !== top - 1 || f.touching || f.faces === 'structure') continue;
                    const list = sides.get(f.dir) ?? [];
                    list.push(f.cell);
                    sides.set(f.dir, list);
                }
                const busy = new Set();
                for (const f of plan.featuresByStructure.get(s.id) ?? [])if (f.cell !== undefined && f.dir !== undefined && (f.type === 'arrow-slit' || f.type === 'window' || f.type === 'door')) busy.add(f.cell * 4 + f.dir);
                for (const [d, cells] of sides){
                    if (cells.length < 2) continue;
                    cells.sort((a, b)=>a - b);
                    const mid = cells[Math.floor((cells.length - 1) / 2)];
                    const pick = busy.has(mid * 4 + d) ? cells.find((c)=>!busy.has(c * 4 + d)) : mid;
                    if (pick !== undefined) out.push({
                        anchor: pick,
                        structure: s.id,
                        key: `banner${d}`,
                        data: {
                            what: 'banner',
                            wall: pick,
                            dir: d,
                            back: 0.02
                        }
                    });
                }
            }
            if (s.kind === 'marble' && role === 'quay-wall' && lucky(seed, RULE, s.cells[0], 'cannon', DEPTH.cannon)) {
                const clear = clearways(facts);
                const spots = [];
                for (const c of s.cells){
                    const up = above(c);
                    if (up === NO_CELL || facts.structureAt.get(up) === s.id) continue;
                    for (const d of DIRS){
                        const [dx, dz] = DIR4[d];
                        if (openWater(facts, keyX(c) + dx, keyZ(c) + dz) && clear.free(up, edgePos(d))) spots.push({
                            cell: up,
                            dir: d
                        });
                    }
                }
                spots.sort((a, b)=>hash(seed, RULE, a.cell, a.dir) - hash(seed, RULE, b.cell, b.dir) || a.cell - b.cell);
                if (spots[0]) out.push({
                    anchor: spots[0].cell,
                    structure: s.id,
                    key: 'cannon',
                    data: {
                        what: 'cannon',
                        ...spots[0]
                    }
                });
            }
        }
        for (const f of plan.features){
            if (f.type !== 'portcullis' || f.cell === undefined) continue;
            const arch = f.cell;
            for (const axis of [
                0,
                1
            ]){
                const a = neighbor(arch, axis === 0 ? 3 : 0), b = neighbor(arch, axis === 0 ? 1 : 2);
                if (facts.kinds.get(a) !== 'marble' && facts.kinds.get(b) !== 'marble') continue;
                const through = axis === 0 ? [
                    0,
                    2
                ] : [
                    3,
                    1
                ];
                for (const p of through){
                    for (const side of [
                        a,
                        b
                    ]){
                        if (facts.kinds.get(side) !== 'marble') continue;
                        const n = neighbor(side, p);
                        if (n === NO_CELL || facts.kinds.has(n)) continue;
                        out.push({
                            anchor: side,
                            structure: facts.structureAt.get(side),
                            key: `torch${p}`,
                            data: {
                                what: 'torch',
                                wall: side,
                                dir: p,
                                back: 0.01
                            }
                        });
                    }
                }
                break;
            }
        }
        return out;
    },
    claims: (c)=>c.data.what === 'cannon' ? [
            slot.floor(c.data.cell, edgePos(c.data.dir))
        ] : [
            slot.custom('wall-face', c.data.wall, c.data.dir)
        ],
    apply (c, out, ctx) {
        const d = c.data;
        const look = hash(ctx.seed, RULE, c.anchor, String(c.key)) % 1000;
        if (d.what === 'cannon') {
            out.prop({
                type: 'cannon',
                at: {
                    cell: d.cell,
                    pos: edgePos(d.dir),
                    face: d.dir
                },
                params: {
                    look
                }
            });
            return;
        }
        const mount = out.socket({
            type: 'wall-mount',
            cell: d.wall,
            dir: d.dir,
            structure: c.structure
        });
        if (d.what === 'banner') out.prop({
            type: 'wall-banner',
            at: {
                socket: mount
            },
            params: {
                color: townColor(ctx.seed),
                look,
                back: d.back
            }
        });
        else {
            const torch = out.prop({
                type: 'torch',
                at: {
                    socket: mount
                },
                params: {
                    back: d.back
                }
            });
            out.socket({
                type: 'lamp-head',
                owner: torch,
                cell: d.wall,
                dir: d.dir,
                structure: c.structure
            });
        }
    }
});
