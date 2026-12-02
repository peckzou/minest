import { CELL_H, SEA_Y } from '../../core/grid.js';
import { multiply, transformPoint } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { portPoint, yawOfDir } from '../../rules/roles/port-shape.js';
import { PORT } from '../../style/port.js';
import { place } from '../motion/pose.js';
import { removalPuff } from '../ships/puff.js';
import { fxOf } from '../fx/fx.js';
import { easeInOut, easeOut, pop } from '../motion/ease.js';
import { wakeRing } from '../boats/afloat.js';
import { lifeLow, phoneSized } from '../quality.js';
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
const DUST = {
    actor: 'puff',
    variant: 'dust',
    params: {
        look: 1
    }
};
const SPLASH = {
    actor: 'puff',
    variant: 'pop',
    params: {
        look: 2
    }
};
const SET_TIME = 0.28;
export const APRON = CELL_H + 0.02;
export class Yard {
    stage;
    seed;
    key;
    stacks = [];
    arrivals = [];
    loose = [];
    lost = new Map();
    constructor(stage, seed, key){
        this.stage = stage;
        this.seed = seed;
        this.key = key;
    }
    layout(pp, arrive = false) {
        const old = new Map(this.stacks.map((s)=>[
                s.key,
                s
            ]));
        const next = [];
        for (const spot of pp.yard.stacks){
            const [x, z] = portPoint(pp.port, spot.i + 1, pp.port.depth - spot.r - 0.5);
            const doorsAlong = spot.unpack ? true : rand(this.seed, 'yard-doors', this.key, spot.i, spot.r) < 0.5;
            const yaw = yawOfDir(doorsAlong ? (pp.port.along + 2) % 4 : pp.port.along);
            const key = `${Math.round(x * 2)},${Math.round(z * 2)},${spot.max}`;
            const had = old.get(key);
            if (had && Math.abs(had.x - x) < 1e-6 && Math.abs(had.z - z) < 1e-6) {
                old.delete(key);
                next.push(had);
                continue;
            }
            next.push({
                key,
                spot,
                x,
                z,
                y: APRON,
                yaw,
                boxes: []
            });
        }
        for (const s of old.values())this.clear(s);
        const fresh = next.filter((s)=>!this.stacks.includes(s));
        this.stacks = next;
        this.fill(fresh, arrive);
    }
    fill(stacks, arrive) {
        const heights = stacks.map((s)=>{
            const r = (what)=>rand(this.seed, 'yard', this.key, s.key, what);
            return s.spot.unpack ? 1 : Math.min(s.spot.max, Math.floor(r('h') * (s.spot.max + 1) * PORT.yardFill * 1.6));
        });
        const total = heights.reduce((x, y)=>x + y, 0);
        const gap = Math.min(0.09, 1.1 / Math.max(1, total));
        let n = 0;
        stacks.forEach((s, i)=>{
            for(let k = 0; k < heights[i]; k++){
                const look = Math.floor(rand(this.seed, 'yard', this.key, s.key, `look${k}`) * 6);
                this.push(s, look, true, arrive ? 0.35 + gap * n++ : -1);
            }
        });
    }
    push(s, look, full, delay) {
        const at = this.placeOf(s, s.boxes.length);
        const h = this.stage.spawn({
            actor: 'container',
            params: {
                look
            }
        }, delay < 0 ? place(at.x, at.y, at.z, at.yaw) : HIDDEN);
        const box = {
            h,
            look,
            full
        };
        s.boxes.push(box);
        if (delay >= 0) this.arrivals.push({
            box,
            at,
            age: -delay
        });
    }
    get looseCap() {
        return phoneSized() || lifeLow() ? 16 : 40;
    }
    scatter(s, from, power) {
        const out = [];
        while(s.boxes.length){
            const k = s.boxes.length - 1;
            const box = s.boxes.pop();
            const at = this.placeOf(s, k);
            const r = (w)=>rand(this.seed, 'blown', this.key, s.key, k, w);
            let dx = from ? at.x - from[0] : r('dx') - 0.5, dz = from ? at.z - from[1] : r('dz') - 0.5;
            const d = Math.hypot(dx, dz) || 1;
            dx /= d;
            dz /= d;
            const sp = (1.2 + 1.6 * r('sp') + k * 0.5) * Math.min(1.6, 0.6 + power);
            if (this.loose.length >= this.looseCap) {
                removalPuff(this.stage, this.seed, at.x, at.y + PORT.boxH / 2, at.z, 1.1, k);
                box.h.release();
                this.lost.set(s, (this.lost.get(s) ?? 0) + 1);
                continue;
            }
            const a = r('axis') * Math.PI * 2;
            this.loose.push({
                box,
                home: s,
                x: at.x,
                y: at.y,
                z: at.z,
                vx: dx * sp + (r('jx') - 0.5) * 0.6,
                vy: 2.2 + 1.8 * r('vy') + k * 0.4,
                vz: dz * sp + (r('jz') - 0.5) * 0.6,
                yaw: at.yaw,
                ax: Math.cos(a),
                az: Math.sin(a),
                roll: 0,
                spin: (r('spin') < 0.5 ? -1 : 1) * (3 + 4 * r('spin2')),
                state: 'fly',
                t: 0
            });
            out.push(box);
        }
        return out;
    }
    dropLoose(box, at, home) {
        if (this.loose.length >= this.looseCap) {
            removalPuff(this.stage, this.seed, at.x, at.y + PORT.boxH / 2, at.z, 1.1, 99);
            box.h.release();
            return;
        }
        this.loose.push({
            box,
            home,
            x: at.x,
            y: at.y,
            z: at.z,
            vx: 0,
            vy: 0,
            vz: 0,
            yaw: at.yaw,
            ax: 1,
            az: 0,
            roll: 0,
            spin: 1.5,
            state: 'fly',
            t: 0
        });
    }
    whereIs(box) {
        const l = this.loose.find((q)=>q.box === box);
        return l ? [
            l.x,
            l.y + PORT.boxH * 0.6,
            l.z
        ] : null;
    }
    putBack(sound) {
        let n = 0;
        for (const l of this.loose){
            if (l.state === 'fly' || l.state === 'back' || !l.home || !this.stacks.includes(l.home) || !sound(l.home)) continue;
            const busy = this.loose.filter((q)=>q.state === 'back' && q.home === l.home).length;
            if (l.home.boxes.length + busy >= l.home.spot.max) continue;
            if (n++ > 0) continue;
            if (l.state === 'float') wakeRing(this.stage, l.x, l.z, 0.5, 2.4, 1.6);
            l.from = {
                x: l.x,
                y: l.y,
                z: l.z,
                roll: l.roll
            };
            l.state = 'back';
            l.t = 0;
        }
        for (const [s, k] of this.lost){
            if (!this.stacks.includes(s)) {
                this.lost.delete(s);
                continue;
            }
            if (!sound(s) || this.loose.some((q)=>q.home === s)) continue;
            const room = Math.max(0, Math.min(k, s.spot.max - s.boxes.length));
            this.lost.delete(s);
            for(let i = 0; i < room; i++)this.push(s, Math.floor(rand(this.seed, 'again', s.key, i) * 6), true, 0.4 + i * 0.3);
        }
    }
    stepLoose(dt, ground) {
        const G = 9;
        this.loose = this.loose.filter((l)=>{
            l.t += dt;
            if (l.state === 'fly') {
                l.vy -= G * dt;
                l.x += l.vx * dt;
                l.y += l.vy * dt;
                l.z += l.vz * dt;
                l.roll += l.spin * dt;
                const g = ground(l.x, l.z);
                const floor = g ?? SEA_Y - PORT.boxH * 0.45;
                if (l.y <= floor && l.vy < 0) {
                    l.y = floor;
                    const q = Math.PI / 2;
                    l.roll = Math.round(l.roll / q) * q;
                    if (g === null) {
                        l.state = 'float';
                        wakeRing(this.stage, l.x, l.z, 0.6, 3, 2.2);
                        fxOf(this.stage).play(SPLASH, 0.6, (t, m)=>place(l.x, SEA_Y + 0.3 * Math.sin(t * Math.PI), l.z, 0, 0.5 * (1 - t), 0.5 * (1 - t), 0.5 * (1 - t), m));
                    } else {
                        l.state = 'rest';
                        fxOf(this.stage).play(DUST, 0.6, (t, m)=>{
                            const sc = 0.45 * (1 - t);
                            place(l.x, l.y + 0.1, l.z, 0, sc, sc, sc, m);
                        });
                    }
                }
            } else if (l.state === 'float') {
                l.y = SEA_Y - PORT.boxH * 0.45 + 0.04 * Math.sin(l.t * 1.7);
            } else if (l.state === 'back' && l.from && l.home) {
                const to = this.nextOf(l.home);
                if (!to || !this.stacks.includes(l.home)) {
                    l.state = 'rest';
                    return true;
                }
                const k = Math.min(1, l.t / 1.1);
                const e = easeInOut(k);
                l.x = l.from.x + (to.x - l.from.x) * e;
                l.z = l.from.z + (to.z - l.from.z) * e;
                l.y = l.from.y + (to.y - l.from.y) * e + Math.sin(k * Math.PI) * 1.2;
                l.roll = l.from.roll * (1 - e);
                l.yaw = to.yaw;
                if (k >= 1) {
                    this.put(l.home, l.box);
                    return false;
                }
            }
            const c = Math.cos(l.roll), sn = Math.sin(l.roll);
            const [ax, az] = [
                l.ax,
                l.az
            ];
            const t1 = 1 - c;
            const R = [
                t1 * ax * ax + c,
                sn * az,
                t1 * ax * az,
                0,
                -sn * az,
                c,
                sn * ax,
                0,
                t1 * ax * az,
                -sn * ax,
                t1 * az * az + c,
                0,
                0,
                0,
                0,
                1
            ];
            const yawM = place(0, 0, 0, l.yaw);
            const m = multiply(R, yawM);
            const mid = PORT.boxH / 2;
            const off = transformPoint(m, [
                0,
                mid,
                0
            ]);
            m[12] = l.x - off[0];
            m[13] = l.y + mid - off[1];
            m[14] = l.z - off[2];
            l.box.h.setMatrix(m);
            return true;
        });
    }
    update(dt, ground = ()=>null) {
        if (this.loose.length) this.stepLoose(dt, ground);
        if (!this.arrivals.length) return;
        this.arrivals = this.arrivals.filter((a)=>{
            a.age += dt;
            if (!this.stacks.some((s)=>s.boxes.includes(a.box))) return false;
            if (a.age < 0) return true;
            const k = Math.min(1, a.age / SET_TIME);
            const s = Math.max(0.001, pop(k));
            const drop = 0.45 * (1 - easeOut(k));
            a.box.h.setMatrix(place(a.at.x, a.at.y + drop, a.at.z, a.at.yaw, s, s, s));
            if (k < 1) return true;
            fxOf(this.stage).play(DUST, 0.5, (t, m)=>{
                const r = 0.35 + 0.5 * easeOut(t), sc = 0.28 * (1 - t);
                place(a.at.x + Math.sin(a.at.yaw) * r, a.at.y + 0.05, a.at.z + Math.cos(a.at.yaw) * r, a.at.yaw, sc, sc, sc, m);
            });
            return false;
        });
    }
    placeOf(s, k) {
        return {
            x: s.x,
            y: s.y + k * PORT.boxH,
            z: s.z,
            yaw: s.yaw
        };
    }
    topOf(s) {
        return s.boxes.length ? this.placeOf(s, s.boxes.length - 1) : null;
    }
    nextOf(s) {
        return s.boxes.length < s.spot.max ? this.placeOf(s, s.boxes.length) : null;
    }
    take(s) {
        return s.boxes.pop() ?? null;
    }
    put(s, box) {
        const at = this.placeOf(s, s.boxes.length);
        box.h.setMatrix(place(at.x, at.y, at.z, at.yaw));
        s.boxes.push(box);
    }
    get count() {
        let n = 0;
        for (const s of this.stacks)n += s.boxes.length;
        return n + this.loose.length;
    }
    clear(s) {
        s.boxes.forEach((b, k)=>{
            const at = this.placeOf(s, k);
            removalPuff(this.stage, this.seed, at.x, at.y + PORT.boxH / 2, at.z, 1.1, k + s.spot.i * 7);
            b.h.release();
        });
        s.boxes = [];
    }
    remove() {
        for (const l of this.loose){
            removalPuff(this.stage, this.seed, l.x, l.y + PORT.boxH / 2, l.z, 1.1, 77);
            l.box.h.release();
        }
        this.loose = [];
        for (const s of this.stacks)this.clear(s);
        this.stacks = [];
    }
    release() {
        for (const l of this.loose)l.box.h.release();
        this.loose = [];
        for (const s of this.stacks)for (const b of s.boxes)b.h.release();
        this.stacks = [];
    }
}
