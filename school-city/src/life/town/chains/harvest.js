import { keyZ, opposite } from '../../../core/grid.js';
import { rand } from '../../../core/rand.js';
import { plantGarden } from '../../../gen/floor/garden.gen.js';
import { WHEAT_ROWS } from '../../../gen/floor/gardens.js';
import { MeshBuilder, PATTERN } from '../../../gen/mesh.js';
import { CHAINS } from '../../../style/town-life.js';
import { place } from '../../motion/pose.js';
import { heapSpots } from '../board.js';
import { keepHand, reaches, standAt } from '../hands.js';
export function millHeap(board, mill) {
    return board.store(`mill-heap:${mill.structure}`, heapSpots(mill.cell, opposite(mill.dir ?? 0), board.centre(mill.cell).y, 1, 0.17));
}
export function harvestTime(board) {
    const s = board.season;
    return s.season === 'summer' && s.progress > 0.35 || s.season === 'autumn';
}
export function wheatGrowth(board) {
    const s = board.season;
    switch(s.season){
        case 'spring':
            return s.progress < 0.25 ? 0 : 0.18 + 0.32 * ((s.progress - 0.25) / 0.75);
        case 'summer':
            return 0.5 + 0.5 * Math.min(1, s.progress / 0.35);
        default:
            return 1;
    }
}
export const SHEAVES = 3;
function chaffMesh() {
    const b = new MeshBuilder({
        ink: 'chaff'
    });
    b.setInk('stalk').setColor('#e2bd5c').setPattern(PATTERN.none);
    b.box([
        -0.004,
        0,
        -0.004
    ], [
        0.004,
        0.07,
        0.004
    ]);
    b.setInk('ear').setColor('#c98f32');
    b.box([
        -0.008,
        0.06,
        -0.006
    ], [
        0.008,
        0.09,
        0.006
    ]);
    return b.build();
}
let chaff = null;
export function harvestChain() {
    let fields = [];
    let lastSeason = '';
    const flying = [];
    const stateOf = (f, cell, board)=>{
        const growth = board ? wheatGrowth(board) : 1;
        if (board && board.season.season === 'winter') return {
            growth: 1,
            cut: WHEAT_ROWS,
            from: 0
        };
        return {
            growth,
            cut: f.cut.get(cell) ?? 0,
            from: f.from.get(cell) ?? 0
        };
    };
    const draw = (board, f)=>{
        const stage = board.stage;
        const st = board.shape?.structures.get(f.structure);
        if (!stage || !st || !board.shape) return;
        const growth = wheatGrowth(board);
        const winter = board.season.season === 'winter';
        const whole = !winter && Math.abs(growth - 1) < 1e-6 && [
            ...f.cut.values()
        ].every((n)=>n <= 0);
        const key = whole ? 'whole' : `${winter ? 'w' : ''}${growth.toFixed(2)}|${[
            ...f.cut
        ].map(([c, n])=>`${c}:${n}:${f.from.get(c) ?? 0}`).join(',')}`;
        if (key === f.drawn) {
            f.lifted?.setVisible(false);
            return;
        }
        f.drawn = key;
        f.mesh?.release();
        f.mesh = null;
        if (whole) {
            f.lifted?.release();
            f.lifted = null;
            return;
        }
        f.lifted ??= stage.liftStructure(f.structure);
        f.lifted?.setVisible(false);
        const b = new MeshBuilder({
            ink: f.structure
        });
        const cells = new Set(st.cells);
        plantGarden(b, st, board.shape, (cell)=>cells.has(cell) ? stateOf(f, cell, board) : {
                growth: 1,
                cut: 0,
                from: 0
            });
        f.mesh = stage.spawnMesh(b.build(), [
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1
        ]);
    };
    const release = (f)=>{
        f.mesh?.release();
        f.mesh = null;
        f.lifted?.release();
        f.lifted = null;
        f.drawn = '';
    };
    const flyChaff = (board, x, y, z, n)=>{
        if (!board.stage) return;
        chaff ??= chaffMesh();
        for(let i = 0; i < n; i++){
            const r = (w)=>rand(board.seed, 'chaff', w, board.now, i);
            const a = r('a') * Math.PI * 2;
            flying.push({
                h: board.stage.spawnMesh(chaff, place(x, y, z, a)),
                x,
                y,
                z,
                vx: Math.cos(a) * 0.35,
                vy: 0.5 + r('up') * 0.3,
                vz: Math.sin(a) * 0.35,
                spin: (r('s') - 0.5) * 12,
                t: 0
            });
        }
    };
    const chain = {
        id: 'harvest',
        keeps: (load)=>load === 'scythe',
        get fields () {
            return fields;
        },
        stateOf: (f, cell)=>stateOf(f, cell),
        sync (board) {
            const posts = board.posts('harvest');
            const before = new Map(fields.map((f)=>[
                    f.id,
                    f
                ]));
            fields = [
                ...new Set(posts.map((p)=>p.ref))
            ].map((id)=>{
                const had = before.get(id);
                before.delete(id);
                const cells = posts.filter((p)=>p.ref === id && p.role === 'field');
                const f = had ?? {
                    id,
                    structure: Number(id),
                    cells,
                    mill: undefined,
                    cut: new Map(),
                    from: new Map(),
                    stooks: new Map(),
                    going: new Set(),
                    mowing: new Map(),
                    hands: [
                        null,
                        null
                    ],
                    lifted: null,
                    mesh: null,
                    drawn: ''
                };
                f.cells = cells;
                f.mill = posts.find((p)=>p.ref === id && p.role === 'mill');
                if (f.mill) millHeap(board, f.mill);
                const keep = new Map();
                for (const c of cells){
                    const c0 = board.centre(c.cell);
                    const y = c0.y + 0.01;
                    keep.set(c.cell, board.store(`stook:${c.cell}`, [
                        0,
                        1,
                        2
                    ].map((i)=>({
                            x: c0.x + 0.12 + Math.cos(i * 2.1) * 0.045,
                            y,
                            z: c0.z + Math.sin(i * 2.1) * 0.045,
                            yaw: -i * 2.1
                        }))));
                }
                f.stooks = keep;
                f.hands = f.hands.map((h)=>keepHand(board, chain, h, cells[0].cell, (p)=>p.work?.job === 'gardener' || p.work === null));
                f.drawn = '';
                return f;
            });
            for (const gone of before.values()){
                for (const h of gone.hands)if (h && board.claimedBy(h) === chain) board.unclaim(h);
                release(gone);
            }
        },
        step (dt, _time, board) {
            const season = board.season.season;
            if (season === 'spring' && lastSeason !== '' && lastSeason !== 'spring') for (const f of fields){
                f.cut.clear();
                f.from.clear();
                for (const s of f.stooks.values())while(board.take(s))void 0;
            }
            lastSeason = season;
            for (const f of fields){
                for (const [p, m] of f.mowing){
                    if (p.mode !== 'linger' || p.goal?.errand?.tag !== 'harvest:cut') {
                        f.mowing.delete(p);
                        continue;
                    }
                    const rows = Math.min(WHEAT_ROWS, Math.floor((board.now - m.since) / CHAINS.mow * (WHEAT_ROWS + 1)));
                    const had = f.cut.get(m.cell) ?? 0;
                    const fromN = f.from.get(m.cell) !== 2;
                    const edge = keyZ(m.cell) + (fromN ? Math.max(rows, had) / WHEAT_ROWS : 1 - Math.max(rows, had) / WHEAT_ROWS);
                    p.z = fromN ? Math.max(p.z, Math.min(edge - 0.13, keyZ(m.cell) + 0.8)) : Math.min(p.z, Math.max(edge + 0.13, keyZ(m.cell) + 0.2));
                    if (rows > had) {
                        f.cut.set(m.cell, rows);
                        const c0 = board.centre(m.cell);
                        const edgeZ = keyZ(m.cell) + (f.from.get(m.cell) === 2 ? 1 - rows / WHEAT_ROWS : rows / WHEAT_ROWS);
                        flyChaff(board, c0.x + (rand(board.seed, 'cx', board.now) - 0.5) * 0.5, c0.y + 0.1, edgeZ, 2);
                    }
                }
                draw(board, f);
            }
            for(let i = flying.length - 1; i >= 0; i--){
                const c = flying[i];
                c.t += dt;
                c.x += c.vx * dt;
                c.z += c.vz * dt;
                c.vy -= 2.2 * dt;
                c.y += c.vy * dt;
                if (c.t > 0.6) {
                    c.h.release();
                    flying.splice(i, 1);
                    continue;
                }
                c.h.setMatrix(place(c.x, c.y, c.z, c.spin * c.t, 1.3, 1.3, 1.3));
            }
        },
        dispose () {
            for (const f of fields)release(f);
            for (const c of flying)c.h.release();
            flying.length = 0;
        },
        offer (p, time, board) {
            const f = fields.find((x)=>x.hands.includes(p));
            if (!f || !time.isDay || !harvestTime(board) || board.weather.rain > 0.4) return null;
            const steps = [];
            const heap = f.mill ? millHeap(board, f.mill) : null;
            const stooked = f.cells.find((c)=>board.count(f.stooks.get(c.cell), 'sheaf') > 0);
            if (heap && f.mill && stooked && heap.items.some((x)=>x === null) && reaches(board, p, f.mill.cell)) {
                const from = f.stooks.get(stooked.cell);
                const mill = f.mill;
                const hadScythe = p.load === 'scythe';
                steps.push(board.stepAt(stooked.cell, {
                    ...standAt(board, stooked, 0),
                    pose: 'tend',
                    linger: 0.9,
                    load: hadScythe ? 'scythe' : null,
                    tag: 'harvest:lift',
                    done: (q)=>{
                        if (!board.take(from, 'sheaf')) return false;
                        if (q.load === 'scythe') board.put(from, 'scythe');
                        q.load = 'sheaf';
                    }
                }), board.stepAt(mill.cell, {
                    ...standAt(board, mill, 0.05, 0.25),
                    pose: 'tend',
                    linger: 1,
                    load: 'sheaf',
                    tag: 'harvest:mill',
                    done: (q)=>board.put(heap, 'sheaf') ? void (q.load = null) : false
                }));
                if (hadScythe) steps.push(board.stepAt(stooked.cell, {
                    ...standAt(board, stooked, 0),
                    pose: 'tend',
                    linger: 0.7,
                    tag: 'harvest:scythe',
                    done: (q)=>void (q.load = board.take(from, 'scythe') ?? q.load)
                }));
            }
            const standing = f.cells.filter((c)=>(f.cut.get(c.cell) ?? 0) < WHEAT_ROWS && !f.going.has(c.cell) && ![
                    ...f.mowing.values()
                ].some((m)=>m.cell === c.cell));
            const here = steps.length > 0 ? f.mill.cell : p.cell;
            const cell = standing.sort((a, b)=>board.dist(a.cell, here) - board.dist(b.cell, here) || a.cell - b.cell)[0];
            if (cell) {
                f.going.add(cell.cell);
                const c0 = board.centre(cell.cell);
                const begun = f.from.get(cell.cell);
                const fromSide = begun ?? (board.centre(here).z <= c0.z ? 0 : 2);
                const edge = fromSide === 0 ? -1 : 1;
                steps.push(board.stepAt(cell.cell, {
                    spot: {
                        x: c0.x,
                        z: c0.z + edge * 0.36
                    },
                    face: fromSide === 0 ? 0 : Math.PI,
                    pose: 'mow',
                    linger: CHAINS.mow + 0.6,
                    load: 'scythe',
                    tag: 'harvest:cut',
                    done: (q)=>{
                        f.going.delete(cell.cell);
                        f.from.set(cell.cell, fromSide);
                        f.mowing.set(q, {
                            cell: cell.cell,
                            since: board.now,
                            rows: f.cut.get(cell.cell) ?? 0
                        });
                        q.load = 'scythe';
                    }
                }), board.stepAt(cell.cell, {
                    spot: {
                        x: c0.x,
                        z: c0.z + edge * 0.36
                    },
                    face: fromSide === 0 ? 0 : Math.PI,
                    pose: 'tend',
                    linger: 1.2,
                    load: 'scythe',
                    tag: 'harvest:stook',
                    done: ()=>{
                        f.mowing.forEach((m, who)=>m.cell === cell.cell && f.mowing.delete(who));
                        f.cut.set(cell.cell, WHEAT_ROWS);
                        const stook = f.stooks.get(cell.cell);
                        for(let i = 0; i < SHEAVES; i++)board.put(stook, 'sheaf');
                    }
                }));
            }
            if (steps.length === 0) return null;
            const plan = {
                chain,
                at: 0,
                steps,
                fail: ()=>{
                    if (cell) f.going.delete(cell.cell);
                }
            };
            return plan;
        }
    };
    return chain;
}
