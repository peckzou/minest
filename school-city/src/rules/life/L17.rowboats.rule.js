import { columnIndex, DIR4, inColumnBounds, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { hash, rand } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { BOATS } from '../../style/boats.js';
import { freeWater } from '../roles/dock-shape.js';
import { SHIPS } from '../../style/ships.js';
import { berthZones, edgeWater, shipLanes, zoneGap } from './berths.fact.js';
import { bargeRun, lowObstacles, riverWater } from './L41.river-barge.rule.js';
export default defineRule({
    id: 'L17.rowboats',
    part: 'life',
    tier: 1,
    priority: 830,
    about: 'Reads: mooring sockets, their structures, open water in front of them. Claims: the mooring socket. Emits: one rowboat per dock or quay of 2+ cells, up to one per 3 cells.',
    find ({ facts }) {
        const byStructure = new Map();
        const reach = edgeWater(facts);
        const river = riverWater(facts, lowObstacles(facts));
        const run = bargeRun(facts);
        const reachOut = (p, q)=>{
            const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
            return [
                p[0] + (p[0] - q[0]) / l * 1.8,
                p[1] + (p[1] - q[1]) / l * 1.8
            ];
        };
        const runPts = run && run.route.length > 1 ? [
            reachOut(run.route[0], run.route[1]),
            ...run.route,
            reachOut(run.route.at(-1), run.route.at(-2))
        ] : [];
        const inRun = (x, z)=>{
            for(let i = 1; i < runPts.length; i++){
                const a = runPts[i - 1], b = runPts[i];
                const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez || 1;
                const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2));
                if (Math.hypot(a[0] + ex * t - x, a[1] + ez * t - z) < 1.4) return true;
            }
            return false;
        };
        for (const s of socketsOfType(facts, 'mooring')){
            if (s.structure === undefined || s.dir === undefined) continue;
            const [dx, dz] = DIR4[s.dir];
            const x = keyX(s.cell), z = keyZ(s.cell);
            if (!freeWater(facts, x + dx, z + dz) || !freeWater(facts, x + 2 * dx, z + 2 * dz)) continue;
            if (!reach[columnIndex(x + dx, z + dz)] && !river(x + dx, z + dz)) continue;
            if ([
                0.7,
                1.1,
                1.5
            ].some((k)=>inRun(x + dx * k + 0.5, z + dz * k + 0.5))) continue;
            const list = byStructure.get(s.structure);
            if (list) list.push(s);
            else byStructure.set(s.structure, [
                s
            ]);
        }
        const taken = [];
        const queues = [
            ...byStructure.keys()
        ].sort((a, b)=>a - b).map((id)=>{
            const structure = facts.structures.get(id);
            const moorings = byStructure.get(id);
            const cells = structure.kind === 'dock' ? structure.cells.length : moorings.length * 2;
            const want = Math.max(1, Math.ceil(cells / Math.max(1, BOATS.rowPerCells)));
            const order = [
                ...moorings
            ].sort((a, b)=>rand(facts.seed, 'L17', a.cell, a.dir) - rand(facts.seed, 'L17', b.cell, b.dir) || a.cell - b.cell);
            return {
                id,
                want,
                order,
                n: 0
            };
        });
        const out = [];
        const near = new Set();
        for (const [c, k] of facts.kinds){
            if (k !== 'dock' || keyY(c) !== 0) continue;
            for(let dz = -3; dz <= 3; dz++){
                for(let dx = -3; dx <= 3; dx++){
                    const x = keyX(c) + dx, z = keyZ(c) + dz;
                    if (freeWater(facts, x, z)) near.add(columnIndex(x, z));
                }
            }
        }
        const cap = Math.max(0, Math.min(Math.round(SHIPS.rowboatsMax), Math.floor(near.size / 5)));
        const zones = berthZones(facts);
        const inLane = shipLanes(facts);
        const places = [];
        const rests = [];
        const reachable = (x, z)=>inColumnBounds(x, z) && freeWater(facts, x, z) && (reach[columnIndex(x, z)] === 1 || river(x, z));
        const apart = (x, z, d)=>places.every(([px, pz])=>Math.hypot(px - x, pz - z) >= d) && rests.every(([px, pz])=>Math.hypot(px - x, pz - z) >= d);
        const placeFor = (wx, wz, rx, rz)=>{
            const found = [];
            for(let dz = -8; dz <= 8; dz++){
                for(let dx = -8; dx <= 8; dx++){
                    const cx = wx + dx, cz = wz + dz;
                    if (cx < 1 || cz < 1 || cx > SIZE_X - 2 || cz > SIZE_Z - 2 || !reachable(cx, cz)) continue;
                    const px = cx + 0.5, pz = cz + 0.5;
                    if (zones.some((s)=>zoneGap(s, px, pz) < 0.55) || inRun(px, pz) || !apart(px, pz, 1.4) || inLane(px, pz)) continue;
                    found.push([
                        Math.hypot(px - rx, pz - rz),
                        px,
                        pz
                    ]);
                }
            }
            found.sort((a, b)=>a[0] - b[0]);
            for (const [d, px, pz] of found){
                let ok = true;
                for(let t = 0; t <= d && ok; t += 0.2)ok = freeWater(facts, Math.floor(rx + (px - rx) * t / d), Math.floor(rz + (pz - rz) * t / d));
                if (ok) return [
                    px,
                    pz
                ];
            }
            return null;
        };
        for(let more = true; more && out.length < cap;){
            more = false;
            for (const q of queues){
                if (out.length >= cap) break;
                while(q.n < q.want && q.order.length){
                    const s = q.order.shift();
                    const [dx, dz] = DIR4[s.dir];
                    const wx = keyX(s.cell) + dx, wz = keyZ(s.cell) + dz;
                    if (taken.some(([tx, tz])=>Math.max(Math.abs(tx - wx), Math.abs(tz - wz)) < 2)) continue;
                    const rx = wx + 0.5 + dx * 0.1, rz = wz + 0.5 + dz * 0.1;
                    if (!apart(rx, rz, 1.4)) continue;
                    let place = null;
                    if (zones.some((z)=>[
                            -0.4,
                            0,
                            0.4
                        ].some((k)=>zoneGap(z, rx + dx * k, rz + dz * k) < 0.3))) {
                        place = placeFor(wx, wz, rx, rz);
                        if (!place) continue;
                        places.push(place);
                    }
                    rests.push([
                        rx,
                        rz
                    ]);
                    taken.push([
                        wx,
                        wz
                    ]);
                    out.push({
                        anchor: s.cell,
                        structure: q.id,
                        key: `m${s.dir}`,
                        data: {
                            socket: s.id,
                            rank: out.length,
                            asideX: place ? place[0] : NaN,
                            asideZ: place ? place[1] : NaN
                        }
                    });
                    q.n++;
                    more = true;
                    break;
                }
            }
        }
        return out;
    },
    claims: (c)=>[
            slot.socket(c.data.socket)
        ],
    apply (c, out, ctx) {
        out.actor({
            type: 'rowboat',
            at: {
                socket: c.data.socket
            },
            home: c.structure,
            params: {
                look: hash(ctx.seed, 'L17', 'look', c.anchor, c.key ?? 0) % 8,
                line: BOATS.line,
                rank: c.data.rank,
                ...Number.isFinite(c.data.asideX) ? {
                    asideX: c.data.asideX,
                    asideZ: c.data.asideZ
                } : {}
            }
        });
    }
});
