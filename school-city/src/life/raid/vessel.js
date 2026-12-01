import { SEA_Y } from '../../core/grid.js';
import { BOAT, LONGSHIP, longshipMesh, longshipSailMesh, longshipYardMesh, lootHeapMesh, oarBankMesh, raidBoatMesh, shipOars } from '../../parts/raid/longship.js';
import { hullRing, wakeRing } from '../boats/afloat.js';
import { mapEdge } from '../../rules/life/ship-routes.js';
import { swellAt } from '../boats/afloat.js';
import { oarStroke } from '../ships/body.js';
import { clamp01, easeInOut } from '../motion/ease.js';
import { fly, mulInto } from '../motion/pose.js';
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
    -60,
    0,
    1
];
export class Vessel {
    stage;
    kind;
    size;
    look;
    phase;
    x = 0;
    z = 0;
    yaw = 0;
    beach = 0;
    sail = 0;
    fill = 0.8;
    rowing = 0;
    stroke = 0;
    astern = false;
    heap = 0;
    hurt = 0;
    sink = 0;
    list = 1;
    burnt = 0;
    seats = [];
    hull;
    length;
    hullH;
    yardH = null;
    sailH = null;
    oarsH;
    heapH = null;
    heapShown = 0;
    oldHeaps = [];
    swell = {
        heave: 0,
        roll: 0,
        pitch: 0
    };
    cut = false;
    released = false;
    m = new Array(16).fill(0);
    tmp = new Array(16).fill(0);
    tmp2 = new Array(16).fill(0);
    oarKit;
    fx = null;
    lastX = NaN;
    lastZ = NaN;
    wakeIn = 0;
    lastStroke = 0;
    constructor(stage, kind, size, look, phase){
        this.stage = stage;
        this.kind = kind;
        this.size = size;
        this.look = look;
        this.phase = phase;
        const ship = kind === 'ship';
        this.hull = ship ? {
            stern: LONGSHIP.stern * size,
            bow: LONGSHIP.bow * size,
            halfBeam: LONGSHIP.halfBeam * size
        } : {
            stern: BOAT.stern,
            bow: BOAT.bow,
            halfBeam: BOAT.halfBeam
        };
        this.length = this.hull.bow - this.hull.stern;
        this.hullH = stage.spawnMesh(ship ? longshipMesh(size, look) : raidBoatMesh(look), HIDDEN);
        if (ship) {
            this.yardH = stage.spawnMesh(longshipYardMesh(size), HIDDEN);
            this.sailH = stage.spawnMesh(longshipSailMesh(size), HIDDEN);
        }
        this.oarsH = [
            1,
            -1
        ].map((side)=>stage.spawnMesh(oarBankMesh(side, ship ? size : 1, !ship), HIDDEN));
        this.oarKit = ship ? shipOars(size) : BOAT;
        const o = this.oarKit;
        const k = ship ? size : 1;
        for(let i = 0; i < o.oars; i++){
            const z = (o.oarZ0 + (o.oarZ1 - o.oarZ0) * i / Math.max(1, o.oars - 1)) * k + (ship ? 0.05 : 0.04);
            for (const side of [
                1,
                -1
            ])this.seats.push({
                x: side * (ship ? 0.29 : 0.17) * k,
                y: (ship ? 0.07 : 0.05) * k,
                z,
                face: Math.PI,
                sit: true
            });
        }
        if (ship) {
            this.seats.unshift({
                x: 0,
                y: 0.12 * k,
                z: 1.75 * k,
                face: 0,
                sit: false
            });
            this.seats.push({
                x: 0.18 * k,
                y: 0.12 * k,
                z: -1.95 * k,
                face: 0,
                sit: false
            });
        } else {
            this.seats.unshift({
                x: 0,
                y: 0.07,
                z: 0.78,
                face: 0,
                sit: false
            });
            this.seats.push({
                x: 0,
                y: 0.06,
                z: -0.72,
                face: 0,
                sit: true
            });
        }
    }
    seatAt(i) {
        const s = this.seats[i % this.seats.length];
        const m = this.m;
        return {
            x: m[0] * s.x + m[4] * s.y + m[8] * s.z + m[12],
            y: m[1] * s.x + m[5] * s.y + m[9] * s.z + m[13],
            z: m[2] * s.x + m[6] * s.y + m[10] * s.z + m[14],
            heading: this.yaw + s.face
        };
    }
    beside(along, side, off = 0.35) {
        const sx = Math.sin(this.yaw), cz = Math.cos(this.yaw);
        const w = this.hull.halfBeam + off;
        return {
            x: this.x + sx * along + cz * side * w,
            z: this.z + cz * along - sx * side * w
        };
    }
    held = null;
    aground = null;
    off = {
        x: 0,
        z: 0,
        yaw: 0
    };
    draw(seconds, wind) {
        if (this.released) return;
        if (this.held || this.aground) {
            if (this.held) for(let i = 0; i < 16; i++)this.m[i] = this.held[i];
            else fly(this.x, this.aground.ground + this.hull.halfBeam * 0.55, this.z, this.yaw, 0, 1.15 * this.list, 1, this.m);
            this.hullH.setMatrix(this.m);
            this.sailH?.setVisible(false);
            if (this.yardH) {
                const t = this.tmp;
                t.fill(0);
                t[0] = 1;
                t[5] = 1;
                t[10] = 1;
                t[15] = 1;
                t[13] = LONGSHIP.yardY * this.size;
                t[14] = LONGSHIP.mastZ * this.size;
                this.yardH.setMatrix(mulInto(this.tmp2, this.m, t));
            }
            this.rowing = this.held ? 1 : 0;
            this.stroke = seconds * 1.6 % 1;
            this.poseOars();
            this.heapH?.setMatrix(this.m);
            this.setCut(false);
            return;
        }
        const sw = swellAt(seconds, this.phase, this.length, wind * (1 - this.beach), this.swell);
        const beach = easeInOut(clamp01(this.beach));
        const s = clamp01(this.sink);
        const y = SEA_Y + sw.heave * (1 - beach) + beach * 0.08 * this.size - s * s * (0.9 + this.length * 0.2 + (this.kind === 'ship' ? LONGSHIP.yardY * this.size : 0));
        const pitch = sw.pitch * (1 - beach) + beach * 0.07 - s * 0.35;
        const roll = sw.roll * (1 - beach) + s * this.list * 0.5;
        fly(this.x, y, this.z, this.yaw, pitch, roll, 1, this.m);
        this.hullH.setMatrix(this.m);
        const ship = this.kind === 'ship';
        if (ship && this.yardH && this.sailH) {
            const k = this.size;
            const t = this.tmp;
            t.fill(0);
            t[0] = 1;
            t[5] = 1;
            t[10] = 1;
            t[15] = 1;
            t[13] = LONGSHIP.yardY * k;
            t[14] = LONGSHIP.mastZ * k;
            this.yardH.setMatrix(mulInto(this.tmp2, this.m, t));
            const set = this.hurt >= 1 ? 0 : easeInOut(clamp01(this.sail));
            if (set < 0.04) this.sailH.setVisible(false);
            else {
                this.sailH.setVisible(true);
                t[5] = set;
                t[10] = Math.max(0.2, this.fill);
                this.sailH.setMatrix(mulInto(this.tmp2, this.m, t));
            }
        }
        this.poseOars();
        this.wake(seconds);
        const want = Math.min(3, this.heap);
        if (want !== this.heapShown) {
            this.heapShown = want;
            this.heapH?.setVisible(false);
            if (this.heapH) this.oldHeaps.push(this.heapH);
            this.heapH = want > 0 ? this.stage.spawnMesh(lootHeapMesh(want, ship ? this.size : 0.7), HIDDEN) : null;
            if (this.heapH && this.cut) this.heapH.setParams(1, 0, 0, -2);
        }
        if (this.heapH) {
            const t = this.tmp;
            t.fill(0);
            t[0] = 1;
            t[5] = 1;
            t[10] = 1;
            t[15] = 1;
            t[13] = (ship ? 0.07 : 0.05) * (ship ? this.size : 1);
            t[14] = ship ? -0.75 * this.size : -0.2;
            this.heapH.setMatrix(mulInto(this.tmp2, this.m, t));
        }
        this.setCut(mapEdge(this.x, this.z) > -this.length * 0.6);
    }
    poseOars() {
        const ship = this.kind === 'ship';
        const o = this.oarKit;
        const k = ship ? this.size : 1;
        const phase = this.astern ? 1 - this.stroke : this.stroke;
        const [dipRow, sweep] = oarStroke(phase, 1);
        const r = clamp01(this.rowing);
        const tossed = easeInOut(clamp01(this.beach * 1.4 - 0.4));
        const dip = (0.15 + (dipRow - 0.15) * r) * (1 - tossed) - 1.3 * tossed;
        const sw = sweep * r * 0.8;
        this.oarsH.forEach((h, i)=>{
            const side = i === 0 ? 1 : -1;
            const px = side * o.oarX * k, py = o.oarY * k;
            const a = -side * dip;
            const c = Math.cos(a), sn = Math.sin(a);
            const m = this.tmp;
            m.fill(0);
            m[0] = c;
            m[1] = sn;
            m[2] = side * sw;
            m[4] = -sn;
            m[5] = c;
            m[10] = 1;
            m[15] = 1;
            m[12] = px - (m[0] * px + m[4] * py);
            m[13] = py - (m[1] * px + m[5] * py);
            m[14] = -(m[2] * px);
            h.setMatrix(mulInto(this.tmp2, this.m, m));
            h.setVisible(this.hurt < 3 || this.sink < 0.6);
        });
    }
    wake(seconds) {
        const fx = this.fx;
        if (!fx || this.sink > 0.2) return;
        const moved = Number.isNaN(this.lastX) ? 0 : Math.hypot(this.x - this.lastX, this.z - this.lastZ);
        this.lastX = this.x;
        this.lastZ = this.z;
        this.wakeIn -= 1 / 60;
        if (moved > 0.004 && this.wakeIn <= 0 && !this.cut && this.beach < 0.5) {
            this.wakeIn = this.kind === 'ship' ? 0.55 : 0.45;
            hullRing(fx, this.x, this.z, this.yaw, this.hull.halfBeam * 2, this.length, 1.5);
        }
        const caught = this.stroke < this.lastStroke;
        this.lastStroke = this.stroke;
        if (caught && this.rowing > 0.5 && this.beach < 0.3 && !this.cut) {
            const o = this.oarKit, k = this.kind === 'ship' ? this.size : 1;
            for (const side of [
                1,
                -1
            ]){
                for (const z of [
                    o.oarZ0,
                    o.oarZ1
                ]){
                    const lx = side * (o.oarX + o.oarLength * 0.82) * k, lz = z * k;
                    const m = this.m;
                    wakeRing(fx, m[0] * lx + m[8] * lz + m[12], m[2] * lx + m[10] * lz + m[14], 0.09 * k, 2.2, 0.7);
                }
            }
        }
        void seconds;
    }
    setCut(on) {
        if (on === this.cut || this.released) return;
        this.cut = on;
        const w = on ? -2 : 0;
        for (const h of [
            this.hullH,
            this.yardH,
            this.sailH,
            this.heapH,
            ...this.oarsH
        ])h?.setParams(1, 0, 0, w);
    }
    get edgeCut() {
        return this.cut;
    }
    loseSail() {
        this.sailH?.setVisible(false);
    }
    hideAll() {
        for (const h of [
            this.hullH,
            this.yardH,
            this.sailH,
            this.heapH,
            ...this.oarsH
        ])h?.setVisible(false);
    }
    release() {
        if (this.released) return;
        this.released = true;
        for (const h of [
            this.hullH,
            this.yardH,
            this.sailH,
            this.heapH,
            ...this.oarsH,
            ...this.oldHeaps
        ])h?.release();
    }
}
