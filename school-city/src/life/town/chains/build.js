import { DIR4, keyX, keyY, keyZ, key } from '../../../core/grid.js';
import { rand } from '../../../core/rand.js';
import { BUILD } from '../../../style/town-life.js';
import { DIR_HEADING } from '../board.js';
import { canWork, reaches } from '../hands.js';
const BUILT = new Set([
    'house',
    'tower',
    'marble',
    'lighthouse',
    'windmill'
]);
const BIG = new Set([
    'tower',
    'marble',
    'lighthouse',
    'windmill'
]);
export function buildChain() {
    const jobs = [];
    let count = 0;
    let lastJob = -Infinity;
    const recent = [];
    const standsOf = (board, s)=>{
        const st = board.shape?.structures.get(s);
        const nav = board.nav;
        if (!st || !nav) return [];
        const low = Math.min(...st.cells.map((c)=>keyY(c)));
        const out = [];
        for (const c of st.cells){
            if (keyY(c) !== low) continue;
            for(let d = 0; d < 4; d = d + 1){
                const [dx, dz] = DIR4[d];
                const at = key(keyX(c) + dx, low, keyZ(c) + dz);
                if (!nav.nodeAt.has(at) || st.cells.includes(at) || out.some((o)=>o.cell === at)) continue;
                out.push({
                    cell: at,
                    dir: (d + 2) % 4
                });
            }
        }
        return out.sort((a, b)=>a.cell - b.cell);
    };
    const chain = {
        id: 'build',
        jobs,
        landed (cell, board) {
            const now = board.now;
            recent.push(now);
            while(recent.length > 0 && now - recent[0] > 5)recent.shift();
            const s = board.shape?.structureAt.get(cell);
            const st = s !== undefined ? board.shape?.structures.get(s) : undefined;
            if (s === undefined || !st || !BUILT.has(st.kind)) return;
            const existing = jobs.find((j)=>j.structure === s && !j.done);
            if (existing) return;
            const flood = recent.length > BUILD.flood;
            if (now - lastJob < (flood ? BUILD.floodGap : BUILD.gap) || jobs.filter((j)=>!j.done).length >= BUILD.most) return;
            lastJob = now;
            const big = BIG.has(st.kind) || st.cells.length >= 6;
            jobs.push({
                n: ++count,
                structure: s,
                at: now,
                stands: [],
                builders: [],
                watchers: [],
                wantBuilders: 2,
                wantWatchers: big ? BUILD.watchers : 0,
                stores: [],
                done: false
            });
        },
        sync (board) {
            for (const j of jobs){
                if (j.done) continue;
                const st = board.shape?.structures.get(j.structure);
                if (!st) {
                    j.done = true;
                    continue;
                }
                j.stands = standsOf(board, j.structure);
                j.stores = j.stores.map((s)=>board.store(s.key, s.spots));
            }
            for(let i = jobs.length - 1; i >= 0; i--)if (jobs[i].done && jobs[i].builders.every((b)=>!board.plans.has(b))) jobs.splice(i, 1);
        },
        step (_dt, _time, board) {
            for (const j of jobs){
                if (j.done) continue;
                if (board.now - j.at > BUILD.lapse && j.builders.length === 0) j.done = true;
                if (board.now - j.at > BUILD.lapse * 3) j.done = true;
            }
        },
        offer (p, time, board) {
            if (!canWork(p) || board.claimedBy(p) || time.isNight) return null;
            for (const j of jobs){
                if (j.done || board.now - j.at > BUILD.lapse) continue;
                if (j.stands.length === 0) j.stands = standsOf(board, j.structure);
                if (j.stands.length === 0) continue;
                const nearest = j.stands.reduce((a, b)=>board.dist(b.cell, p.cell) < board.dist(a.cell, p.cell) ? b : a);
                if (board.dist(nearest.cell, p.cell) > BUILD.reach || !reaches(board, p, nearest.cell)) continue;
                if (j.builders.length < j.wantBuilders) return builderPlan(board, p, j);
                if (j.watchers.length < j.wantWatchers) return watcherPlan(board, p, j);
            }
            return null;
        }
    };
    const standFor = (board, j, i)=>{
        const s = j.stands[(i * 3 + j.n) % j.stands.length];
        const c = board.centre(s.cell);
        const [dx, dz] = DIR4[s.dir];
        return {
            cell: s.cell,
            dir: s.dir,
            spot: {
                x: c.x + dx * 0.2,
                z: c.z + dz * 0.2
            },
            face: DIR_HEADING[s.dir]
        };
    };
    const builderPlan = (board, p, j)=>{
        const i = j.builders.length;
        const load = i === 0 ? 'ladder' : 'hod';
        const at = standFor(board, j, i);
        const home = board.homeStep(p, {
            tag: 'build:home',
            load
        });
        if (!home) return null;
        j.builders.push(p);
        const [dx, dz] = DIR4[at.dir];
        const c = board.centre(at.cell);
        const toWall = load === 'ladder' ? 0.16 : 0.1;
        const store = board.store(`build:${j.n}:${i}`, [
            {
                x: c.x - dz * 0.28 + dx * toWall,
                y: c.y,
                z: c.z + dx * 0.28 + dz * toWall,
                yaw: at.face
            }
        ]);
        j.stores.push(store);
        const work = BUILD.hammer * (0.85 + rand(p.seed, 'hammer', j.n) * 0.3);
        return {
            chain,
            at: 0,
            steps: [
                board.stepAt(at.cell, {
                    spot: at.spot,
                    face: at.face,
                    pose: 'tend',
                    linger: 0.8,
                    load,
                    brisk: true,
                    tag: 'build:set-down',
                    done: (q)=>{
                        if (j.done || !board.put(store, load)) return false;
                        q.load = null;
                    }
                }),
                board.stepAt(at.cell, {
                    spot: at.spot,
                    face: at.face,
                    pose: 'hammer',
                    linger: work,
                    tag: 'build:hammer'
                }),
                board.stepAt(at.cell, {
                    spot: at.spot,
                    face: at.face,
                    pose: 'tend',
                    linger: 0.8,
                    tag: 'build:pick-up',
                    done: (q)=>{
                        q.load = board.take(store) ?? null;
                        if (j.builders.every((b)=>b === q || !board.plans.has(b) || (board.plans.get(b)?.at ?? 0) >= 2)) j.done = true;
                    }
                }),
                home
            ],
            fail: (q)=>{
                if (!q.load && board.count(store) > 0 && q.mode !== 'gone') q.load = board.take(store);
            }
        };
    };
    const watcherPlan = (board, p, j)=>{
        const i = j.watchers.length + 2;
        const at = standFor(board, j, i);
        j.watchers.push(p);
        const [dx, dz] = DIR4[at.dir];
        const back = {
            x: at.spot.x - dx * 0.35 + (rand(p.seed, 'gawk', j.n) - 0.5) * 0.3,
            z: at.spot.z - dz * 0.35
        };
        return {
            chain,
            at: 0,
            steps: [
                board.stepAt(at.cell, {
                    spot: back,
                    face: at.face,
                    pose: 'look',
                    linger: BUILD.look * (0.8 + rand(p.seed, 'gawk-t', j.n) * 0.4),
                    tag: 'build:look'
                })
            ]
        };
    };
    return chain;
}
