import { BLAST } from '../../style/damage.js';
import { MEND_STEPS } from '../../world/damage.js';
import { rand } from '../../core/rand.js';
export const MEND = {
    quiet: 6,
    stagger: 4,
    step: 2.8,
    crew: 2.2,
    cellsPerTick: 96
};
export const NUKE = {
    fall: 2.4,
    fuse: 0,
    power: 7,
    fly: 2.2,
    crater: 2.6
};
const MEND_CLICK = MEND_STEPS / 4;
import { createMischiefEngine } from './engine.js';
import { NUKE_TIME, waveRadius } from './nuke-timing.js';
import { mischiefDrawn } from './owned.js';
import { harbourOf } from '../ships/visit.js';
import { boatNear } from './boatwreck.js';
import { SIZE_X, SIZE_Z } from '../../core/grid.js';
const WAVE_BATCH = 0.2;
export const STRIKE = {
    at: 0.6,
    flash: 0.22,
    bolt: 0.28,
    linger: 1.4,
    gone: 4.2,
    height: 3.2
};
export class Director {
    engine;
    stage = null;
    host = null;
    shape = null;
    act = false;
    bombs = [];
    nextBomb = 1;
    listeners = [];
    brigades = null;
    pump = null;
    rebuild = true;
    camera = {
        yaw: 45,
        pitch: 35
    };
    constructor(seed){
        this.engine = createMischiefEngine(seed);
    }
    connect(host) {
        this.host = host;
    }
    get active() {
        return this.act;
    }
    get busy() {
        return this.engine.busy || this.bombs.length > 0 || this.waves.length > 0 || this.strikes.length > 0 || this.holds.size > 0;
    }
    hold(key, on) {
        if (on) {
            this.open();
            this.holds.add(key);
        } else this.holds.delete(key);
    }
    holds = new Set();
    threats = [];
    extraVessels = null;
    on(fn) {
        this.listeners.push(fn);
        return ()=>{
            this.listeners = this.listeners.filter((f)=>f !== fn);
        };
    }
    emit(e) {
        for (const fn of this.listeners)fn(e);
    }
    sync(shape) {
        this.shape = shape;
        this.engine.sync(shape);
    }
    get town() {
        return this.shape;
    }
    open() {
        if (this.act) return;
        this.act = true;
        this.host?.begin();
    }
    cellsOf(cell) {
        const s = this.shape;
        const sid = s?.structureAt.get(cell);
        const st = sid === undefined ? undefined : s.structures.get(sid);
        return st ? [
            ...st.cells
        ] : [
            cell
        ];
    }
    ignite(cell) {
        if (!this.shape?.world.blocks.has(cell)) return false;
        this.open();
        const ok = this.engine.ignite(cell);
        if (ok) this.emit({
            type: 'lit',
            cell
        });
        else this.settleSoon();
        return ok;
    }
    strike(cell, point) {
        if (!this.shape?.world.blocks.has(cell)) return false;
        this.open();
        const ok = this.engine.canLight(cell);
        const s = {
            id: this.nextBomb++,
            cell,
            point: [
                point[0],
                point[1],
                point[2]
            ],
            age: 0,
            ok,
            struck: false
        };
        this.strikes.push(s);
        this.emit({
            type: 'cloud',
            strike: s
        });
        return ok;
    }
    strikeVessel(point) {
        this.open();
        const s = {
            id: this.nextBomb++,
            cell: -1,
            point: [
                point[0],
                point[1],
                point[2]
            ],
            age: 0,
            ok: false,
            struck: false
        };
        this.strikes.push(s);
        this.emit({
            type: 'cloud',
            strike: s
        });
    }
    vesselAt(x, z) {
        if (!this.stage) return null;
        const h = harbourOf(this.stage);
        let best = null;
        let bestD = Infinity;
        for (const s of h?.ships ?? []){
            if (s.phase === 'idle' || s.phase === 'sinking' || !s.body) continue;
            const sin = Math.sin(s.pose.yaw), cos = Math.cos(s.pose.yaw);
            const along = Math.max(s.hull.stern, Math.min(s.hull.bow, (x - s.pose.x) * sin + (z - s.pose.z) * cos));
            const cx = s.pose.x + sin * along, cz = s.pose.z + cos * along;
            const d = Math.hypot(x - cx, z - cz) - s.hull.halfBeam;
            if (d < 0.6 && d < bestD) {
                bestD = d;
                best = [
                    cx,
                    cz
                ];
            }
        }
        if (best) return best;
        const raid = this.extraVessels?.(x, z);
        if (raid) return raid;
        const b = boatNear(this.stage, x, z, 0.8, this.clock);
        return b ? [
            b.x,
            b.z
        ] : null;
    }
    clock = 0;
    strikes = [];
    dropBomb(point, fall = 0.7) {
        this.open();
        const bomb = {
            id: this.nextBomb++,
            point: [
                point[0],
                point[1],
                point[2]
            ],
            age: 0,
            fall
        };
        this.bombs.push(bomb);
        this.emit({
            type: 'drop',
            bomb
        });
        return bomb;
    }
    dropNuke(point) {
        this.open();
        const bomb = {
            id: this.nextBomb++,
            point: [
                point[0],
                point[1],
                point[2]
            ],
            age: 0,
            fall: NUKE.fall,
            nuke: true
        };
        this.bombs.push(bomb);
        this.emit({
            type: 'drop',
            bomb
        });
        return bomb;
    }
    waves = [];
    extra = [];
    crater(point) {
        const shape = this.shape;
        if (!shape) return;
        const cx = point[0], cz = point[2];
        for (const [r, pass] of [
            [
                NUKE.crater,
                0
            ],
            [
                NUKE.crater * 0.5,
                1
            ]
        ]){
            const down = [];
            for(let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++){
                for(let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++){
                    if (x < 1 || z < 1 || x > SIZE_X - 2 || z > SIZE_Z - 2) continue;
                    const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz) * (0.85 + rand(x, z, pass, 'rim') * 0.3);
                    if (d > r) continue;
                    if (shape.terrain.height[x + z * SIZE_X] - pass <= 0) continue;
                    down.push(x + z * SIZE_X);
                }
            }
            if (down.length > 0) this.extra.push({
                type: 'land',
                up: [],
                down
            });
        }
    }
    knock(cell) {
        const s = this.shape;
        if (!s?.world.blocks.has(cell)) return false;
        this.open();
        let any = false;
        for (const c of this.cellsOf(cell))any = this.engine.applyDamage(c, 'blast', 1) || any;
        const sid = s.structureAt.get(cell);
        if (any && sid !== undefined) this.emit({
            type: 'knock',
            structure: sid,
            cell
        });
        return any;
    }
    mend(cell, all = false) {
        const s = this.shape;
        if (!s?.world.blocks.has(cell)) return false;
        let any = false;
        for (const c of this.cellsOf(cell))any = this.engine.repair(c, all ? 'all' : MEND_CLICK) || any;
        if (!any) return false;
        const sid = s.structureAt.get(cell);
        if (sid !== undefined) this.emit({
            type: 'mend',
            structure: sid,
            cell
        });
        if (!this.act) {
            this.host?.edit(this.engine.takeEdits());
        }
        return true;
    }
    autoMend(cell) {
        let any = false;
        for (const c of this.cellsOf(cell))any = this.engine.repair(c, 1) || any;
        if (!any) return false;
        const edits = this.engine.takeEdits();
        if (this.act) this.host?.apply(edits);
        else this.host?.amend(edits);
        return true;
    }
    quietFrames = 0;
    settleSoon() {
        this.quietFrames = 0;
    }
    update(dt, env) {
        for(let i = this.strikes.length - 1; i >= 0; i--){
            const s = this.strikes[i];
            s.age += dt;
            if (s.age < STRIKE.at) continue;
            this.strikes.splice(i, 1);
            s.struck = true;
            this.emit({
                type: 'strike',
                strike: s
            });
            if (s.ok && this.engine.ignite(s.cell)) this.emit({
                type: 'lit',
                cell: s.cell
            });
            else this.settleSoon();
        }
        for(let i = this.bombs.length - 1; i >= 0; i--){
            const b = this.bombs[i];
            b.age += dt;
            if (b.age >= b.fall + (b.nuke ? NUKE.fuse : BLAST.fuse)) {
                this.bombs.splice(i, 1);
                if (b.nuke) {
                    const plan = this.engine.blastPlan(b.point, NUKE.power, {
                        fly: NUKE.fly,
                        rim: true,
                        wet: true
                    });
                    this.crater(b.point);
                    this.waves.push({
                        t: 0,
                        hits: plan.hits,
                        next: 0
                    });
                    const blast = {
                        point: [
                            ...b.point
                        ],
                        power: NUKE.power,
                        water: plan.water,
                        hit: plan.hits.map((h)=>({
                                cell: h.cell,
                                stage: h.stage
                            })),
                        lit: []
                    };
                    this.emit({
                        type: 'blast',
                        bomb: b.id,
                        blast,
                        nuke: true
                    });
                    continue;
                }
                const blast = this.engine.blast(b.point, 1);
                this.emit({
                    type: 'blast',
                    bomb: b.id,
                    blast
                });
                for (const cell of blast.lit)this.emit({
                    type: 'lit',
                    cell
                });
            }
        }
        for(let i = this.waves.length - 1; i >= 0; i--){
            const w = this.waves[i];
            const was = w.t;
            w.t += dt;
            if (Math.floor(w.t / WAVE_BATCH) === Math.floor(was / WAVE_BATCH) && w.t < NUKE_TIME.waveTime) continue;
            const r = w.t >= NUKE_TIME.waveTime ? Infinity : waveRadius(w.t);
            while(w.next < w.hits.length && w.hits[w.next].d <= r){
                const h = w.hits[w.next++];
                this.engine.hit(h);
                if (h.light) this.emit({
                    type: 'lit',
                    cell: h.cell
                });
            }
            if (w.next >= w.hits.length) this.waves.splice(i, 1);
        }
        this.engine.step(dt, env);
        this.mendClock += dt;
        if (this.mendClock >= 0.5 && !this.holdEdits) {
            this.mendTick(this.mendClock);
            this.mendClock = 0;
        }
    }
    crewed = new Set();
    remote = new Set();
    mendClock = 0;
    mendOwed = new Map();
    mendFrom = -1;
    mendTick(dt) {
        const shape = this.shape;
        if (!this.rebuild || !shape) return;
        const burning = new Set(this.engine.burning().map((b)=>b.structure));
        const bySid = new Map();
        for (const [cell, b] of shape.world.blocks){
            if (!b.ruin) continue;
            const sid = shape.structureAt.get(cell);
            if (sid === undefined || burning.has(sid)) continue;
            let l = bySid.get(sid);
            if (!l) bySid.set(sid, l = []);
            l.push(cell);
        }
        for (const sid of [
            ...this.mendOwed.keys()
        ])if (!bySid.has(sid)) this.mendOwed.delete(sid);
        const due = [];
        for (const [sid, cells] of [
            ...bySid
        ].sort((a, b)=>a[0] - b[0])){
            const since = Math.min(...cells.map((c)=>this.engine.sinceHit(c)));
            const wait = MEND.quiet + rand(sid, 'mend-wait') * MEND.stagger;
            if (since < wait) {
                this.mendOwed.delete(sid);
                continue;
            }
            const ruins = cells.map((c)=>shape.world.blocks.get(c).ruin);
            if (ruins.some((r)=>(r & 16) !== 0)) continue;
            const owed = this.mendOwed.get(sid);
            const rate = this.crewed.has(sid) || this.remote.has(sid) ? MEND.crew : 1;
            const scaffold = owed === undefined || !ruins.every((r)=>(r & 8) !== 0);
            const steps = scaffold ? 1 : Math.floor((owed + dt * rate) / MEND.step);
            if (steps === 0) this.mendOwed.set(sid, owed + dt * rate);
            else due.push({
                sid,
                cells,
                steps,
                rate
            });
        }
        const turn = [
            ...due.filter((u)=>u.sid > this.mendFrom),
            ...due.filter((u)=>u.sid <= this.mendFrom)
        ];
        let any = false;
        let used = 0;
        let full = false;
        for (const u of turn){
            const cost = u.cells.length * u.steps;
            const owed = this.mendOwed.get(u.sid);
            if (full || used > 0 && used + cost > MEND.cellsPerTick) {
                full = true;
                if (owed !== undefined) this.mendOwed.set(u.sid, Math.min(owed + dt * u.rate, MEND.step));
                continue;
            }
            used += cost;
            this.mendFrom = u.sid;
            if (owed === undefined || !u.cells.every((c)=>(shape.world.blocks.get(c).ruin & 8) !== 0)) {
                for (const c of u.cells)any = this.engine.repair(c, 1) || any;
                this.mendOwed.set(u.sid, rand(u.sid, 'mend-phase') * MEND.step);
                continue;
            }
            let left = owed + dt * u.rate;
            while(left >= MEND.step){
                left -= MEND.step;
                for (const c of u.cells)any = this.engine.repair(c, 1) || any;
            }
            this.mendOwed.set(u.sid, left);
        }
        if (!any) return;
        const edits = this.engine.takeEdits();
        if (edits.length === 0) return;
        if (this.act) this.host?.apply(edits);
        else this.host?.amend(edits);
    }
    holdEdits = false;
    flush() {
        if (this.holdEdits) return;
        const edits = [
            ...this.engine.takeEdits(),
            ...this.extra
        ];
        this.extra = [];
        if (edits.length > 0) {
            if (this.act) this.host?.apply(edits);
            else this.host?.edit(edits);
        }
        if (this.act && !this.busy && edits.length === 0) {
            if (++this.quietFrames > 2) {
                this.act = false;
                this.quietFrames = 0;
                this.host?.end();
            }
        } else this.quietFrames = 0;
    }
    cancel() {
        this.reset();
        if (this.act) {
            this.act = false;
            this.host?.abort();
        }
    }
    undoing() {
        this.emit({
            type: 'undo'
        });
    }
    drawn() {
        return this.stage ? mischiefDrawn(this.stage) : 0;
    }
    reset() {
        this.emit({
            type: 'reset'
        });
        this.holds.clear();
        this.threats = [];
        this.extra = [];
        this.waves = [];
        this.engine.cancel();
        this.mendOwed.clear();
        this.mendFrom = -1;
        this.bombs.length = 0;
        this.strikes.length = 0;
        this.quietFrames = 0;
    }
    detach() {
        this.reset();
        this.act = false;
    }
}
const byStage = new WeakMap();
export function mischiefOf(stage, seed = 0x6d15c) {
    let d = byStage.get(stage);
    if (!d) {
        byStage.set(stage, d = new Director(seed));
        d.stage = stage;
    }
    return d;
}
