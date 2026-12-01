import { columnIndex, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { toolMesh, TOOL_PIECE } from '../../parts/people/extras.js';
import { buildPerson, lookOf, PIECES } from '../../parts/people/person.js';
import { poseOf, rigMatrices } from '../../parts/people/pose.js';
import { hullSize } from '../../rules/life/berths.fact.js';
import { BARGE_CLEAR, bargeWater, lowObstacles } from '../../rules/life/L41.river-barge.rule.js';
import { beyond, edgePoints, graphFrom, hullClear, mapEdge, pathAt, pathOf, routeTo, seaField } from '../../rules/life/ship-routes.js';
import { SHIPS } from '../../style/ships.js';
import { PALETTE, RAMPS } from '../../style/palette.js';
import { swellAt, wakeRing } from '../boats/afloat.js';
import { angleDelta, approach, easeInOut, glide } from '../motion/ease.js';
import { fly } from '../motion/pose.js';
import { onTwos } from '../motion/twos.js';
import { ShipBody } from './body.js';
import { clearAhead, floatPoints } from './news.js';
import { removalPuff } from './puff.js';
import { nearestFree } from './visit.js';
const HIDDEN = [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1
];
const LIE = 18;
const HULL = hullSize('barge');
export class Barge {
    stage;
    seed;
    id;
    a;
    b;
    arrive;
    body;
    path = null;
    leg = null;
    mode = 'run';
    s = 0;
    way = 1;
    lying = LIE * 0.5;
    speed = 0;
    x = 0;
    z = 0;
    yaw = 0;
    from = {
        x: 0,
        z: 0,
        yaw: 0
    };
    flip = false;
    get hullWay() {
        return this.mode === 'run' || this.mode === 'coming' || this.mode === 'leaving' ? this.way * (this.flip ? -1 : 1) : this.way;
    }
    to = {
        x: 0,
        z: 0,
        yaw: 0
    };
    t = 0;
    swell = {
        heave: 0,
        roll: 0,
        pitch: 0
    };
    drawn = NaN;
    phase;
    wake = 0;
    m = new Array(16).fill(0);
    bridges = new Set();
    field = null;
    gone = false;
    look;
    man;
    pole;
    mats = new Float32Array(80);
    world = new Array(16).fill(0);
    constructor(stage, seed, id, look, a, b, arrive = false){
        this.stage = stage;
        this.seed = seed;
        this.id = id;
        this.a = a;
        this.b = b;
        this.arrive = arrive;
        this.body = new ShipBody(stage, 'barge', look, HIDDEN, 0);
        this.phase = rand(seed, 'barge', id);
        this.look = {
            ...lookOf(rand(seed, 'bargeman', id) * 1e9 >>> 0),
            dress: false,
            hat: 'straw',
            hatColor: PALETTE.yellow,
            top: RAMPS.roof[3],
            child: false
        };
        const meshes = buildPerson(this.look, `bargeman-${id}`);
        this.man = PIECES.map((p)=>stage.spawnMesh(meshes[p], HIDDEN));
        this.pole = stage.spawnMesh(toolMesh('pole', RAMPS.wood[1]), HIDDEN);
        this.x = a[0];
        this.z = a[1];
    }
    hurt = 0;
    static hull = HULL;
    hit(stage) {
        if (stage <= this.hurt || this.gone) return;
        this.hurt = stage;
        this.body.damage({
            sails: this.body.rig.sails.map((_, i)=>i)
        });
        if (stage === 3) {
            this.mode = 'sinking';
            this.t = 0;
            for (const h of [
                ...this.man,
                this.pole
            ])h.setVisible(false);
        } else if (stage === 2 && this.mode === 'run') {
            this.mode = 'leaving';
            this.leg = this.field ? this.toEdge([
                this.x,
                this.z
            ], false) : null;
            this.s = 0;
            this.t = 0;
            if (!this.leg) this.mode = 'resident';
        }
    }
    get leaving() {
        return this.mode === 'leaving' || this.mode === 'resident';
    }
    toEdge(from, reverse) {
        const field = this.field;
        const g = graphFrom(field, from, BARGE_CLEAR);
        const ends = edgePoints(field, SHIPS.edgeIn, BARGE_CLEAR).filter((e)=>g.cost[columnIndex(Math.floor(e.x), Math.floor(e.z))] < Infinity);
        ends.sort((p, q)=>g.cost[columnIndex(Math.floor(p.x), Math.floor(p.z))] - g.cost[columnIndex(Math.floor(q.x), Math.floor(q.z))]);
        const e = ends[0];
        if (!e) return null;
        const route = routeTo(g, from, [
            e.x,
            e.z
        ]);
        if (!route) return null;
        const out = beyond(HULL);
        const pts = [
            ...route,
            [
                e.x - Math.sin(e.yaw) * out,
                e.z - Math.cos(e.yaw) * out
            ]
        ];
        return pathOf(reverse ? pts.reverse() : pts);
    }
    sync(shape) {
        const low = lowObstacles(shape.facts);
        this.field = seaField(low);
        this.bridges.clear();
        for (const [c, k] of shape.facts.kinds){
            const col = columnIndex(keyX(c), keyZ(c));
            if (shape.terrain.height[col] === 0 && (keyY(c) >= 1 || k === 'arch')) this.bridges.add(col);
        }
        if (this.mode !== 'nudging' && !hullClear(this.field, HULL, this.x, this.z, this.yaw, -0.05)) {
            this.nudge();
            return;
        }
        if (this.mode === 'leaving' || this.mode === 'resident') {
            this.leg = this.toEdge([
                this.x,
                this.z
            ], false);
            if (this.leg) {
                this.mode = 'leaving';
                this.s = 0;
            } else this.mode = 'resident';
            return;
        }
        const g = graphFrom(seaField(bargeWater(shape.facts)), this.a, BARGE_CLEAR);
        const route = routeTo(g, this.a, this.b);
        const was = this.path;
        this.path = route ? pathOf(route) : null;
        if (this.arrive && !was) {
            this.arrive = false;
            this.leg = this.toEdge(this.a, true);
            if (this.leg) {
                this.mode = 'coming';
                this.s = 0;
                const p = pathAt(this.leg, 0);
                this.x = p.x;
                this.z = p.z;
                this.yaw = p.yaw;
                return;
            }
        }
        if (this.path && was && this.mode === 'run') {
            let best = 0, bestD = Infinity;
            for(let s = 0; s <= this.path.length; s += 0.1){
                const p = pathAt(this.path, s);
                const d = Math.hypot(p.x - this.x, p.z - this.z);
                if (d < bestD) {
                    bestD = d;
                    best = s;
                }
            }
            this.s = best;
        }
        if (!this.path && this.mode === 'run') this.leave(shape);
    }
    leave(shape) {
        this.mode = 'leaving';
        this.sync(shape);
    }
    nudge() {
        const to = this.field ? nearestFree(this.field, HULL, {
            x: this.x,
            z: this.z,
            yaw: this.yaw
        }) : null;
        if (!to) {
            removalPuff(this.stage, this.seed, this.x, SEA_Y + 0.3, this.z, 1.4, 7);
            this.gone = true;
            return;
        }
        this.from = {
            x: this.x,
            z: this.z,
            yaw: this.yaw
        };
        this.to = to;
        this.t = 0;
        this.mode = 'nudging';
    }
    update(dt, signals) {
        if (this.gone) return null;
        if (this.mode === 'sinking') {
            this.t += dt;
            const k = Math.min(1, this.t / 7);
            fly(this.x, SEA_Y - 2.4 * k * k, this.z, this.yaw, 0.1 + Math.min(0.35, this.t * 0.06), Math.min(0.4, this.t * 0.07), 1, this.m);
            this.body.pose(this.m, this.yaw);
            if (k >= 1) this.gone = true;
            return null;
        }
        let moving = false;
        const pole = (path, target)=>{
            const left = Math.abs(target - this.s);
            const here = pathAt(path, this.s);
            const me = {
                x: this.x,
                z: this.z,
                yaw: here.yaw + (target < this.s ? Math.PI : 0),
                stern: HULL.stern,
                bow: HULL.bow,
                halfBeam: HULL.halfBeam,
                speed: this.speed
            };
            const want = SHIPS.poleSpeed * Math.min(1, 0.25 + left / 2.5) * Math.min(1, 0.3 + this.t / 3) * clearAhead(me, floatPoints(this.stage));
            this.speed += (want - this.speed) * glide(1.2, dt);
            this.s = target > this.s ? Math.min(target, this.s + this.speed * dt) : Math.max(target, this.s - this.speed * dt);
            const p = pathAt(path, this.s);
            const px = this.x, pz = this.z;
            this.x = p.x;
            this.z = p.z;
            const back = pathAt(path, Math.max(0, this.s - 1.2)), fore = pathAt(path, Math.min(path.length, this.s + 1.2));
            let aim = Math.hypot(fore.x - back.x, fore.z - back.z) > 0.05 ? Math.atan2(fore.x - back.x, fore.z - back.z) : p.yaw;
            if (this.flip) aim += Math.PI;
            if (Math.abs(angleDelta(this.yaw, aim)) > Math.PI / 2) {
                this.flip = !this.flip;
                aim += Math.PI;
            }
            this.yaw += angleDelta(this.yaw, aim) * glide(5, dt);
            this.wake += Math.hypot(this.x - px, this.z - pz);
            return Math.abs(target - this.s) < 1e-6;
        };
        this.t += dt;
        if (this.mode === 'run' && this.path) {
            if (this.lying > 0) {
                this.lying -= dt;
                this.speed = 0;
                this.t = 0;
            } else {
                moving = true;
                if (pole(this.path, this.way > 0 ? this.path.length : 0)) {
                    this.way = -this.way;
                    this.lying = LIE;
                }
            }
        } else if (this.mode === 'coming' && this.leg) {
            moving = true;
            this.way = 1;
            if (pole(this.leg, this.leg.length)) {
                this.mode = 'run';
                this.s = 0;
                this.lying = LIE * 0.5;
            }
        } else if (this.mode === 'leaving' && this.leg) {
            moving = true;
            this.way = 1;
            if (pole(this.leg, this.leg.length)) {
                this.gone = true;
                return null;
            }
        } else if (this.mode === 'nudging') {
            const k = easeInOut(Math.min(1, this.t / 2));
            this.x = this.from.x + (this.to.x - this.from.x) * k;
            this.z = this.from.z + (this.to.z - this.from.z) * k;
            this.yaw = this.from.yaw + angleDelta(this.from.yaw, this.to.yaw) * k;
            if (this.t >= 2) {
                this.mode = 'leaving';
                this.leg = this.field ? this.toEdge([
                    this.x,
                    this.z
                ], false) : null;
                this.s = 0;
                if (!this.leg) this.mode = 'resident';
            }
        }
        const hx = Math.sin(this.yaw) * this.hullWay, hz = Math.cos(this.yaw) * this.hullWay;
        let under = false;
        for(let d = -1.6; d <= 2.4 && !under; d += 0.4){
            const cx = Math.floor(this.x + hx * d), cz = Math.floor(this.z + hz * d);
            if (cx >= 0 && cz >= 0 && cx < SIZE_X && cz < SIZE_Z && this.bridges.has(columnIndex(cx, cz))) under = true;
        }
        this.body.lower = approach(this.body.lower, under ? 1 : 0, dt / 1.6);
        const wind = signals.wind(this.x, this.z);
        const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw);
        const along = (wind.dirX * sn + wind.dirZ * cs) * this.hullWay;
        this.body.setAll(moving && !under && this.body.lower < 0.05 && along > 0.35 ? 1 : 0);
        const now = onTwos(signals.time.seconds, this.phase);
        if (now !== this.drawn) {
            this.drawn = now;
            swellAt(now, this.phase, 1.2, wind.strength * 0.5, this.swell);
            this.body.trim(1 / 12, {
                lee: (wind.dirX * cs - wind.dirZ * sn) * this.hullWay,
                along,
                strength: wind.strength
            }, SHIPS.sailTime);
        }
        fly(this.x, SEA_Y + this.swell.heave * 0.5, this.z, this.yaw, this.swell.pitch * 0.4, this.swell.roll * 0.4, 1, this.m);
        const edge = Math.max(mapEdge(this.x + sn * 2, this.z + cs * 2), mapEdge(this.x - sn * 2, this.z - cs * 2));
        this.body.setCut(edge > -2);
        for (const h of [
            ...this.man,
            this.pole
        ])h.setParams(1, 0, 0, edge > -2 ? -1 : 0);
        this.body.pose(this.m, Math.atan2(wind.dirX, wind.dirZ));
        if (this.wake > 0.9) {
            this.wake = 0;
            wakeRing(this.stage, this.x - hx * 1.4, this.z - hz * 1.4, 0.3, 2.2, 1.8);
        }
        this.drawMan(signals, moving);
        return {
            x: this.x,
            z: this.z,
            yaw: this.yaw,
            stern: HULL.stern,
            bow: HULL.bow,
            halfBeam: HULL.halfBeam,
            speed: moving ? this.speed : 0
        };
    }
    drawMan(signals, moving) {
        const rig = this.body.rig;
        const zl = this.hullWay > 0 ? rig.hull.z(0.13, 0.2) : rig.hull.z(0.88, 0.2);
        const deck = rig.spec.decks[0].y;
        const m = this.m;
        const x = m[8] * zl + m[4] * deck + m[12], y = m[9] * zl + m[5] * deck + m[13], z = m[10] * zl + m[6] * deck + m[14];
        const heading = this.yaw + (this.hullWay > 0 ? 0 : Math.PI);
        const t = signals.time.seconds + this.phase * 5;
        const pose = poseOf(moving ? 'sweep' : 'stand', moving ? t * 0.6 : t);
        rigMatrices(this.look, pose, this.mats);
        const c = Math.cos(heading) * this.look.scale, sn = Math.sin(heading) * this.look.scale;
        for(let i = 0; i < 5; i++){
            const k = i * 16, w = this.world;
            for(let col = 0; col < 4; col++){
                const o = k + col * 4;
                const lx = this.mats[o], ly = this.mats[o + 1], lz = this.mats[o + 2];
                w[col * 4] = c * lx + sn * lz + (col === 3 ? x : 0);
                w[col * 4 + 1] = this.look.scale * ly + (col === 3 ? y : 0);
                w[col * 4 + 2] = -sn * lx + c * lz + (col === 3 ? z : 0);
                w[col * 4 + 3] = col === 3 ? 1 : 0;
            }
            this.man[i].setMatrix(w);
            if (i === TOOL_PIECE.pole) this.pole.setMatrix(w);
        }
    }
    release() {
        this.body.release();
        for (const h of this.man)h.release();
        this.pole.release();
    }
}
