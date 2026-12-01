import { below, CELL_H, columnIndex, inColumnBounds, key, keyX, keyZ, SEA_Y } from '../../core/grid.js';
import { ruinCause, ruinMending, ruinProgress, ruinStage } from '../../world/damage.js';
import { rand } from '../../core/rand.js';
import { portCell, portPlanOfStructure } from '../../rules/roles/port-shape.js';
import { PORT } from '../../style/port.js';
import { defineSystem } from '../api.js';
import { fxOf } from '../fx/fx.js';
import { easeIn, easeOut } from '../motion/ease.js';
import { place } from '../motion/pose.js';
import { lifeLow, phoneSized } from '../quality.js';
import { harbourOf } from '../ships/visit.js';
import { Crane } from './crane.js';
import { newVisit, nextJob } from './work.js';
import { DockWorkers } from './workers.js';
import { Yard } from './yard.js';
import { Fires } from './harm.js';
import { mischiefOf } from '../mischief/director.js';
import { wakeRing } from '../boats/afloat.js';
import { removalPuff } from '../ships/puff.js';
const states = new WeakMap();
export function portLifeOf(stage) {
    return states.get(stage) ?? null;
}
export function craneCap() {
    return Math.round(lifeLow() ? PORT.cranesLow : phoneSized() ? PORT.cranesPhone : PORT.cranesMoving);
}
function shipFor(stage, port, moored) {
    for (const s of harbourOf(stage)?.ships ?? []){
        if (s.kind !== 'freighter' || !s.body || s.berth.port !== port || s.orphan) continue;
        if (s.phase === 'moored') return s;
        if (!moored && (s.phase === 'swing-in' || s.phase === 'warp-in' || s.phase === 'arriving' && s.voyage !== null && s.voyage.path.length - s.s < 28)) return s;
    }
    return null;
}
const POP = [
    0,
    1,
    2,
    3
].map((look)=>({
        actor: 'puff',
        variant: 'pop',
        params: {
            look
        }
    }));
export function deckPuffs(stage, seed, cells) {
    if (!cells.length) return;
    const fx = fxOf(stage);
    const sorted = [
        ...cells
    ].sort((a, b)=>keyX(a) + keyZ(a) - (keyX(b) + keyZ(b)) || a - b);
    const every = phoneSized() || lifeLow() ? 2 : 1;
    const gap = Math.min(0.03, 0.8 / sorted.length);
    sorted.forEach((c, i)=>{
        if (i % every) return;
        const x = keyX(c) + 0.5, z = keyZ(c) + 0.5, y = CELL_H + 0.1;
        const r = (w)=>rand(seed, 'deck-puff', c, w);
        const a = r('a') * Math.PI * 2;
        fx.play(POP[i % POP.length], 0.45, (t, m)=>{
            const s = 0.42 * (t < 0.3 ? easeOut(t / 0.3) : 1 - easeIn((t - 0.3) / 0.7));
            place(x + Math.cos(a) * 0.15 * t, y + 0.25 * easeOut(t), z + Math.sin(a) * 0.15 * t, a, s, s, s, m);
        }, {
            delay: i * gap,
            smooth: true
        });
    });
}
const ruinAt = (shape, c)=>shape.world.blocks.get(c)?.ruin;
export function groundOf(shape) {
    return (x, z)=>{
        const ix = Math.floor(x), iz = Math.floor(z);
        if (!inColumnBounds(ix, iz)) return null;
        const dock = key(ix, 0, iz);
        if (shape.kinds.get(dock) === 'dock' && ruinStage(ruinAt(shape, dock)) < 3) return CELL_H + 0.02;
        const h = shape.terrain.height[columnIndex(ix, iz)];
        return h >= 1 ? h * CELL_H : null;
    };
}
function soundBay(shape, pp) {
    return (s)=>[
            s.spot.i,
            s.spot.i + 1
        ].every((i)=>!ruinAt(shape, portCell(pp.port, i, s.spot.r)));
}
function worst(shape, cells) {
    let stage = 0, fire = false, mending = false, progress = 1;
    for (const c of cells){
        const r = ruinAt(shape, c);
        if (!r) continue;
        if (ruinStage(r) > stage) {
            stage = ruinStage(r);
            fire = ruinCause(r) === 'fire';
        }
        if (ruinMending(r)) {
            mending = true;
            progress = Math.min(progress, ruinProgress(r));
        }
    }
    return {
        stage,
        fire,
        mending,
        progress: mending ? progress : 0
    };
}
function harm(state, shape) {
    for (const port of state.ports.values()){
        const pp = port.plan;
        for (const s of port.yard.stacks){
            const d = worst(shape, [
                portCell(pp.port, s.spot.i, s.spot.r),
                portCell(pp.port, s.spot.i + 1, s.spot.r)
            ]);
            if (d.stage === 0 && !d.mending) {
                state.alight.delete(s);
                continue;
            }
            if (d.mending) continue;
            if (d.stage >= 2 && !d.fire && s.boxes.length) {
                const from = state.blast ? [
                    state.blast.x,
                    state.blast.z
                ] : null;
                const thrown = port.yard.scatter(s, from, state.blast?.power ?? 1);
                thrown.forEach((box, k)=>{
                    if (rand(state.seed, 'box-fire', s.key, k) < 0.35) state.fires.light(()=>port.yard.whereIs(box), 0.32, 14 + 10 * rand(state.seed, 'box-life', s.key, k), k);
                });
            } else if (d.fire && !state.alight.has(s) && s.boxes.length) {
                state.alight.add(s);
                state.fires.light(()=>port.yard.stacks.includes(s) ? topOf(port.yard, s) : null, 0.38, 22, s.spot.i);
            }
        }
    }
    for (const [id, c] of state.cranes){
        const d = worst(shape, state.footprint.get(id) ?? []);
        const was = c.harmed;
        c.setHarm(d.stage, d.fire, d.mending, d.progress);
        if (!was && d.stage > 0 && !d.mending) {
            c.firePoints().forEach((_, k)=>state.fires.light(()=>state.cranes.get(id) === c ? c.firePoints()[k] ?? null : null, c.large ? 0.5 : 0.4, 26, k + 3));
        }
    }
}
function topOf(yard, s) {
    const p = yard.topOf(s);
    return p ? [
        p.x,
        p.y + PORT.boxH,
        p.z
    ] : null;
}
function crashed(state, shape, pts) {
    const ground = groundOf(shape);
    pts.forEach(([x = 0, y = 0, z = 0], k)=>{
        if (ground(x, z) === null) {
            wakeRing(state.stage, x, z, 0.8, 3.4, 2.4);
            removalPuff(state.stage, state.seed, x, SEA_Y + 0.2, z, 1.2, 40 + k);
        } else removalPuff(state.stage, state.seed, x, Math.max(y, CELL_H) + 0.1, z, 1.8, 50 + k);
    });
}
export function portsOf(shape) {
    const out = new Map();
    for (const [id, r] of shape.roles){
        if (r.role !== 'port') continue;
        const pp = portPlanOfStructure(shape, id);
        if (pp) out.set(id, pp);
    }
    return out;
}
export default defineSystem({
    id: 'port',
    order: 45,
    create (ctx) {
        const state = {
            cranes: new Map(),
            craneAt: new Map(),
            ports: new Map(),
            shape: null,
            stage: ctx.stage,
            seed: ctx.seed,
            leaving: [],
            spec: new Map(),
            shown: false,
            fires: new Fires(ctx.stage),
            blast: null,
            footprint: new Map(),
            alight: new Set(),
            off: ()=>{}
        };
        state.off = mischiefOf(ctx.stage).on((e)=>{
            if (e.type === 'blast') state.blast = {
                x: e.blast.point[0],
                z: e.blast.point[2],
                power: e.blast.power
            };
        });
        states.set(ctx.stage, state);
        return state;
    },
    sync (state, next, _prev, ctx) {
        if (next.shape !== state.shape) {
            state.shape = next.shape;
            const now = portsOf(next.shape);
            for (const [id, pp] of now){
                let port = state.ports.get(id);
                if (!port) state.ports.set(id, port = {
                    id,
                    plan: pp,
                    yard: new Yard(ctx.stage, ctx.seed, String(id)),
                    visit: null,
                    workers: null,
                    cells: new Set()
                });
                port.plan = pp;
                port.yard.layout(pp, state.shown);
                const cells = new Set(next.shape.structures.get(id)?.cells ?? []);
                if (state.shown) deckPuffs(ctx.stage, ctx.seed, [
                    ...cells
                ].filter((c)=>!port.cells.has(c)));
                port.cells = cells;
                if (!port.workers && pp.yard.office && pp.yard.pile) port.workers = new DockWorkers(ctx.stage, ctx.seed, `port:${id}`, pp, Math.round(phoneSized() ? PORT.workersPhone : PORT.workers));
                else port.workers?.layout(pp);
            }
            for (const [id, port] of state.ports){
                if (now.has(id)) continue;
                if (port.visit) {
                    port.visit.ship.held = false;
                    port.visit.drop = undefined;
                }
                port.workers?.release();
                port.yard.remove();
                deckPuffs(ctx.stage, ctx.seed, [
                    ...port.cells
                ]);
                state.ports.delete(id);
            }
        }
        if (!next.dressing) return;
        const seen = new Set();
        let fresh = 0;
        const going = (id, c)=>{
            const sp = state.spec.get(id);
            if (sp && state.shown) {
                c.leave(sp);
                state.leaving.push(c);
            } else {
                c.stop();
                c.release();
            }
            state.cranes.delete(id);
            state.craneAt.delete(id);
            state.spec.delete(id);
        };
        for (const a of next.dressing.actors){
            if (a.type !== 'port-crane') continue;
            const actor = a;
            seen.add(actor.id);
            const p = actor.params ?? {};
            const spec = {
                variant: actor.variant ?? 'medium',
                look: p.look ?? 0,
                off: p.off ?? 0,
                lo: p.lo ?? 0,
                hi: p.hi ?? 0
            };
            const had = state.cranes.get(actor.id);
            const was = state.spec.get(actor.id);
            if (had && was) {
                if (was.variant === spec.variant && was.look === spec.look && was.off === spec.off) {
                    had.lo = spec.lo;
                    had.hi = spec.hi;
                    state.spec.set(actor.id, spec);
                    continue;
                }
                going(actor.id, had);
            }
            const body = ctx.stage.instance(actor.id);
            if (!body) continue;
            const crane = new Crane(ctx.stage, actor.id, spec.variant === 'large' ? 'large' : 'medium', spec.look, body, body.base, spec.off, spec.lo, spec.hi, ctx.seed);
            if (state.shown) crane.arrive(0.15 + fresh++ * 0.25);
            crane.onCrash = (pts)=>crashed(state, next.shape, pts);
            state.cranes.set(actor.id, crane);
            state.spec.set(actor.id, spec);
            const at = actor.at && 'cell' in actor.at ? next.shape.structureAt.get(below(actor.at.cell)) : undefined;
            if (at !== undefined) {
                state.craneAt.set(actor.id, at);
                const reach = crane.large ? 1.0 : 0.75;
                state.footprint.set(actor.id, (next.shape.structures.get(at)?.cells ?? []).filter((c)=>{
                    const [lx, , lz] = crane.local(keyX(c) + 0.5, CELL_H, keyZ(c) + 0.5);
                    return Math.abs(lx) <= reach && Math.abs(lz) <= 1.0;
                }));
            }
        }
        for (const [id, c] of [
            ...state.cranes
        ])if (!seen.has(id)) going(id, c);
        state.shown = true;
        harm(state, next.shape);
    },
    update (state, dt) {
        const cap = craneCap();
        for (const port of state.ports.values()){
            const ship = shipFor(state.stage, port.id, true);
            if (port.visit && port.visit.ship !== ship) {
                port.visit.ship.held = false;
                port.visit = null;
            }
            if (ship && !port.visit) {
                port.visit = newVisit(ship, state.seed);
                port.visit.drop = (box, at, home)=>port.yard.dropLoose(box, at, home);
                ship.held = true;
            }
            const coming = ship ?? shipFor(state.stage, port.id, false);
            const reach = (c)=>{
                const cargo = coming?.body?.rig.cargo;
                if (!coming || !cargo) return 0;
                const { x: mx, z: mz, yaw } = coming.mooring;
                const sn = Math.sin(yaw), cs = Math.cos(yaw);
                return cargo.slots.some(([x, , z])=>c.reaches({
                        x: mx + cs * x + sn * z,
                        y: 0,
                        z: mz - sn * x + cs * z,
                        yaw: 0
                    })) ? 1 : 0;
            };
            const cranes = [
                ...state.cranes.entries()
            ].filter(([id])=>state.craneAt.get(id) === port.id).map(([, c])=>c).sort((a, b)=>reach(b) - reach(a) || Number(b.large) - Number(a.large));
            const v = port.visit;
            const overtime = v !== null && v.ship.t > PORT.freighterStay + PORT.freighterHold;
            cranes.forEach((c, k)=>{
                if (c.coming || c.harmed) return;
                if (!coming || k >= cap) {
                    c.park();
                    return;
                }
                c.ready();
                if (!v || c.working || overtime || v.unload + v.load <= 0) return;
                const job = nextJob(state.stage, state.seed, v, port.yard, c);
                if (job) c.start(job);
            });
            if (v && (v.unload + v.load <= 0 || overtime || cranes.slice(0, cap).every((c)=>!c.working)) && !cranes.some((c)=>c.working)) {
                if (v.unload + v.load <= 0 || overtime || v.ship.t > 20) v.ship.held = false;
            }
        }
        for (const c of state.cranes.values())c.update(dt);
        for (const c of state.leaving)c.update(dt);
        state.leaving = state.leaving.filter((c)=>{
            if (!c.gone) return true;
            c.release();
            return false;
        });
        const ground = state.shape ? groundOf(state.shape) : ()=>null;
        for (const port of state.ports.values()){
            port.yard.update(dt, ground);
            if (port.yard.loose.length && state.shape) port.yard.putBack(soundBay(state.shape, port.plan));
            port.workers?.update(dt, port.yard);
        }
        state.fires.update(dt, mischiefOf(state.stage).camera.yaw);
    },
    dispose (state) {
        for (const c of state.cranes.values())c.release();
        state.cranes.clear();
        for (const c of state.leaving)c.release();
        state.leaving = [];
        state.fires.release();
        state.off();
        for (const p of state.ports.values()){
            p.workers?.release();
            p.yard.release();
        }
        state.ports.clear();
    }
});
