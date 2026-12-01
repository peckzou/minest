import { DIR4, keyX, keyY, keyZ, CELL_H } from '../../core/grid.js';
import { usableDoors } from '../../resolve/nav.js';
import { place } from '../motion/pose.js';
import { fxOf } from '../fx/fx.js';
import { CLEAR, SUMMER } from '../season.js';
import { stepTalks } from './talk.js';
export const DIR_HEADING = [
    Math.PI,
    Math.PI / 2,
    0,
    -Math.PI / 2
];
export function createBoard(opts) {
    const plans = new Map();
    const claimed = new Map();
    const stores = new Map();
    const delivered = new Map();
    let posts = new Map();
    let shape = null;
    let dressing = null;
    let now = 0;
    let time = null;
    let season = SUMMER;
    let weather = CLEAR;
    const draw = (s, i)=>{
        const kind = s.items[i];
        s.handles[i]?.release();
        s.handles[i] = null;
        if (!kind || !opts.stage || !opts.restingMesh) return;
        const sp = s.spots[i];
        s.handles[i] = opts.stage.spawnMesh(opts.restingMesh(kind), place(sp.x, sp.y, sp.z, sp.yaw));
    };
    const end = (p, failed)=>{
        const plan = plans.get(p);
        if (!plan) return;
        plans.delete(p);
        if (failed) plan.fail?.(p);
    };
    const host = {
        next (p, t) {
            time = t;
            const plan = plans.get(p);
            if (plan) {
                const s = plan.steps[plan.at];
                if (s) return s;
                plans.delete(p);
            }
            if (p.shutIn || p.leaving || p.scuffle) return null;
            if (p.load && !claimed.get(p)?.keeps?.(p.load)) return null;
            for (const chain of opts.chains){
                const c = claimed.get(p);
                if (c && c !== chain) continue;
                const offer = chain.offer(p, t, board);
                if (offer && offer.steps.length > 0) {
                    plans.set(p, offer);
                    return offer.steps[0];
                }
            }
            return null;
        },
        arrived (p, step) {
            const plan = plans.get(p);
            if (!plan || plan.steps[plan.at] !== step) return;
            const ok = step.done?.(p);
            if (ok === false) {
                end(p, true);
                return;
            }
            plan.at++;
            if (plan.at >= plan.steps.length) plans.delete(p);
        },
        failed (p, step) {
            const plan = plans.get(p);
            if (!plan || plan.steps[plan.at] !== step) return;
            end(p, true);
        }
    };
    const board = {
        host,
        seed: opts.seed,
        crowd: opts.crowd,
        get shape () {
            return shape;
        },
        get dressing () {
            return dressing;
        },
        get nav () {
            return dressing?.nav ?? null;
        },
        chains: opts.chains,
        stage: opts.stage,
        plans,
        get now () {
            return now;
        },
        get season () {
            return season;
        },
        get weather () {
            return weather;
        },
        setSky (s, w) {
            season = s;
            weather = w;
        },
        posts: (chain)=>posts.get(chain) ?? [],
        stores,
        delivered,
        store (key, spots) {
            let s = stores.get(key);
            if (!s) {
                s = {
                    key,
                    spots,
                    items: spots.map(()=>null),
                    handles: spots.map(()=>null),
                    live: true
                };
                stores.set(key, s);
                return s;
            }
            s.live = true;
            const moved = spots.some((sp, i)=>!s.spots[i] || Math.abs(sp.x - s.spots[i].x) > 1e-6 || Math.abs(sp.y - s.spots[i].y) > 1e-6 || Math.abs(sp.z - s.spots[i].z) > 1e-6);
            if (moved || spots.length !== s.spots.length) {
                const items = s.items.filter((x)=>x !== null);
                for (const h of s.handles)h?.release();
                s.spots = spots;
                s.items = spots.map((_, i)=>items[i] ?? null);
                s.handles = spots.map(()=>null);
                s.items.forEach((_, i)=>draw(s, i));
            }
            return s;
        },
        put (s, kind, delivery = false) {
            const i = s.items.findIndex((x)=>x === null);
            if (i < 0 || !s.live) return false;
            s.items[i] = kind;
            if (delivery) delivered.set(kind, (delivered.get(kind) ?? 0) + 1);
            draw(s, i);
            if (opts.stage) {
                const sp = s.spots[i];
                fxOf(opts.stage).play({
                    actor: 'puff',
                    variant: 'dust'
                }, 0.45, (t, m)=>place(sp.x, sp.y + 0.04 + t * 0.12, sp.z, 0, 0.35 + t * 0.5, 0.35 + t * 0.5, 0.35 + t * 0.5, m));
            }
            return true;
        },
        take (s, kind) {
            for(let i = s.items.length - 1; i >= 0; i--){
                const it = s.items[i];
                if (!it || kind && it !== kind) continue;
                s.items[i] = null;
                draw(s, i);
                return it;
            }
            return null;
        },
        count: (s, kind)=>s.items.filter((x)=>x !== null && (!kind || x === kind)).length,
        busy: (p)=>plans.has(p) || claimed.has(p),
        claim (p, chain) {
            claimed.set(p, chain);
        },
        drop (p) {
            end(p, true);
        },
        assign (p, plan) {
            if (p.raider && plan.chain.id !== 'raid') return;
            end(p, true);
            plans.set(p, plan);
            opts.crowd.rethink(p);
        },
        unclaim (p) {
            claimed.delete(p);
        },
        claimedBy: (p)=>claimed.get(p) ?? null,
        centre (cell) {
            return {
                x: keyX(cell) + 0.5,
                y: keyY(cell) * CELL_H,
                z: keyZ(cell) + 0.5
            };
        },
        stepAt (cell, o) {
            return {
                cell,
                spot: o.spot ?? null,
                face: o.face ?? NaN,
                door: o.door ?? null,
                pose: o.pose ?? 'stand',
                linger: o.linger ?? 1,
                load: o.load ?? null,
                tag: o.tag,
                ...o.brisk ? {
                    brisk: true
                } : {},
                ...o.done ? {
                    done: o.done
                } : {}
            };
        },
        stepIn (structure, o) {
            const nav = board.nav;
            if (!nav) return null;
            const doors = usableDoors(nav, structure);
            const door = (o.cell !== undefined ? doors.find((d)=>nav.nodes[d.node].cell === o.cell) : undefined) ?? doors[0];
            if (!door) return null;
            return board.stepAt(nav.nodes[door.node].cell, {
                ...o,
                door: {
                    feature: door.feature,
                    structure
                }
            });
        },
        homeStep (p, o) {
            const s = board.stepIn(p.home, {
                pose: 'stand',
                linger: 0,
                ...o
            });
            return s;
        },
        dist: (a, b)=>Math.abs(keyX(a) - keyX(b)) + Math.abs(keyZ(a) - keyZ(b)),
        walk (a, b) {
            const nav = board.nav, router = opts.crowd.router;
            const na = nav?.nodeAt.get(a), nb = nav?.nodeAt.get(b);
            if (!nav || !router || na === undefined || nb === undefined) return Infinity;
            if (na === nb) return 0;
            return router.find(na, nb)?.cost ?? Infinity;
        },
        sync (nextShape, nextDressing) {
            shape = nextShape;
            if (!nextDressing) return;
            dressing = nextDressing;
            posts = new Map();
            for (const s of nextDressing.sockets){
                if (s.type !== 'errand' && s.type !== 'activity') continue;
                const post = s.type === 'activity' ? {
                    id: s.id,
                    chain: 'activity',
                    role: s.name ?? '',
                    ref: s.owner ?? '',
                    cell: s.cell,
                    ...s.dir !== undefined ? {
                        dir: s.dir
                    } : {},
                    ...s.structure !== undefined ? {
                        structure: s.structure
                    } : {}
                } : readPost(s);
                if (!post) continue;
                const list = posts.get(post.chain);
                if (list) list.push(post);
                else posts.set(post.chain, [
                    post
                ]);
            }
            for (const s of stores.values())s.live = false;
            for (const chain of opts.chains)chain.sync(board);
            for (const [key, s] of stores){
                if (s.live) continue;
                for (const h of s.handles)h?.release();
                stores.delete(key);
            }
            for (const p of [
                ...claimed.keys()
            ])if (p.mode === 'gone' || p.leaving) claimed.delete(p);
            for (const p of [
                ...plans.keys()
            ])if (p.mode === 'gone' || p.leaving) end(p, true);
        },
        step (dt, t) {
            now += dt;
            time = t;
            for (const p of [
                ...plans.keys()
            ])if (p.mode === 'gone') end(p, true);
            for (const p of [
                ...claimed.keys()
            ])if (p.mode === 'gone') claimed.delete(p);
            for (const chain of opts.chains)chain.step?.(dt, t, board);
            stepTalks(board);
        },
        dispose () {
            for (const chain of opts.chains)chain.dispose?.(board);
            for (const s of stores.values())for (const h of s.handles)h?.release();
            stores.clear();
            plans.clear();
            claimed.clear();
        }
    };
    void time;
    return board;
}
function readPost(s) {
    const [chain, role = '', ref = ''] = (s.name ?? '').split('|');
    if (!chain) return null;
    return {
        id: s.id,
        chain,
        role,
        ref,
        cell: s.cell,
        ...s.dir !== undefined ? {
            dir: s.dir
        } : {},
        ...s.structure !== undefined ? {
            structure: s.structure
        } : {}
    };
}
export function wallSpots(cell, dir, n, y) {
    const [dx, dz] = DIR4[dir];
    const cx = keyX(cell) + 0.5, cz = keyZ(cell) + 0.5;
    const out = [];
    const sides = [
        0.3,
        -0.3
    ];
    for(let i = 0; i < n; i++){
        const side = sides[i % 2] + (i >= 2 ? Math.sign(sides[i % 2]) * 0.1 : 0);
        const out_ = -0.36 + Math.floor(i / 4) * 0.13;
        out.push({
            x: cx - dz * side + dx * out_,
            y,
            z: cz + dx * side + dz * out_,
            yaw: DIR_HEADING[dir] + i % 3 * 0.4
        });
    }
    return out;
}
export function heapSpots(cell, dir, y, side = 1, size = 0.2) {
    const [dx, dz] = DIR4[dir];
    const cx = keyX(cell) + 0.5, cz = keyZ(cell) + 0.5;
    const out = [];
    const rows = [
        [
            3,
            0
        ],
        [
            2,
            1
        ],
        [
            1,
            2
        ]
    ];
    for (const [n, row] of rows){
        for(let i = 0; i < n; i++){
            const along = side * (0.2 + (i + row * 0.5) * size * 0.95);
            out.push({
                x: cx - dz * along - dx * 0.36,
                y: y + row * size * 0.8,
                z: cz + dx * along - dz * 0.36,
                yaw: DIR_HEADING[dir] + Math.PI / 2
            });
        }
    }
    return out;
}
export const WORK_POSE = 'tend';
