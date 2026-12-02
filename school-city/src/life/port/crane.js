import { compose, invertAffine, multiply, rotationX, rotationY, translation, transformPoint } from '../../core/mat4.js';
import { APEX_Y, APEX_Z, GIRDER_X, HINGE_Z, JIB_HINGE, MEDIUM_APEX, RAIL, ringTop } from '../../parts/port/crane.part.js';
import { PORT } from '../../style/port.js';
import { angleDelta, clamp01, easeIn, easeInOut, pop } from '../motion/ease.js';
import { removalPuff } from '../ships/puff.js';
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
const SAFE = 1.75;
const BOOM_UP = 1.38;
const LUFF_IDLE = 1.18;
const TROLLEY_PARK = -0.55;
export class Crane {
    stage;
    id;
    body;
    base;
    off;
    lo;
    hi;
    seed;
    large;
    home;
    inv;
    pieces = [];
    top = null;
    jib = null;
    boom = null;
    trolleyH = null;
    spreader = null;
    hook = null;
    ropes = null;
    stays = [];
    pose;
    from;
    target;
    phase = 'idle';
    t = 0;
    dur = 1;
    job = null;
    load = null;
    loadPlace = {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0
    };
    parked = true;
    constructor(stage, id, kind, look, body, base, off, lo, hi, seed = 0){
        this.stage = stage;
        this.id = id;
        this.body = body;
        this.base = base;
        this.off = off;
        this.lo = lo;
        this.hi = hi;
        this.seed = seed;
        this.large = kind === 'large';
        this.home = multiply(base, translation(off, 0, 0.5));
        this.inv = invertAffine(this.home);
        const piece = (variant)=>{
            const h = stage.spawn({
                actor: 'crane-piece',
                variant,
                params: {
                    look
                }
            }, HIDDEN);
            this.pieces.push(h);
            return h;
        };
        if (this.large) {
            this.boom = piece('large-boom');
            this.trolleyH = piece('trolley');
            this.ropes = piece('cables4');
            this.spreader = piece('spreader');
            this.stays = [
                piece('cable'),
                piece('cable')
            ];
        } else {
            this.top = piece('medium-top');
            this.jib = piece('medium-jib');
            this.ropes = piece('cable');
            this.hook = piece('hook');
            this.stays = [
                piece('cable')
            ];
        }
        this.pose = this.idlePose();
        this.from = {
            ...this.pose
        };
        this.target = {
            ...this.pose
        };
        this.draw();
    }
    idlePose() {
        return this.large ? {
            travel: 0,
            raise: BOOM_UP,
            trolley: TROLLEY_PARK,
            slew: 0,
            luff: 0,
            y: PORT.largeBoomY - 1.2,
            yaw: Math.PI / 2
        } : {
            travel: 0,
            raise: 0,
            trolley: 0,
            slew: 0,
            luff: LUFF_IDLE,
            y: mediumIdleY(),
            yaw: 0
        };
    }
    local(x, y, z) {
        return transformPoint(this.inv, [
            x,
            y,
            z
        ]);
    }
    get busy() {
        return this.phase !== 'idle' && this.phase !== 'boom-up';
    }
    reaches(p) {
        const [lx, , lz] = this.local(p.x, p.y, p.z);
        if (this.large) return lx >= this.lo - 0.05 && lx <= this.hi + 0.05 && lz <= PORT.largeOut + 0.6 && lz >= -PORT.largeBack + 0.4;
        const r = Math.hypot(lx, lz);
        return r >= PORT.mediumReachMin && r <= PORT.mediumReachMax;
    }
    start(job) {
        this.job = job;
        this.parked = false;
        this.go(this.large && this.pose.raise > 0.02 ? 'boom-down' : 'to-pick');
    }
    park() {
        this.parked = true;
        if (this.phase === 'idle' && !this.atRest()) this.go('boom-up');
    }
    ready() {
        this.parked = false;
        if (this.phase === 'idle' && this.large && this.pose.raise > 0.02) this.go('boom-down');
    }
    atRest() {
        return this.large ? Math.abs(this.pose.raise - BOOM_UP) < 0.02 : Math.abs(this.pose.luff - LUFF_IDLE) < 0.02;
    }
    get working() {
        return this.job !== null || this.phase === 'rest';
    }
    go(phase) {
        this.phase = phase;
        this.t = 0;
        this.from = {
            ...this.pose
        };
        const tg = {
            ...this.pose
        };
        const cycle = this.large ? PORT.largeCycle : PORT.mediumCycle;
        let raw;
        const over = (p, y)=>{
            if (!p) return;
            const [lx, ly, lz] = this.local(p.x, p.y, p.z);
            void ly;
            if (this.large) {
                tg.travel = Math.max(this.lo, Math.min(this.hi, lx));
                tg.trolley = lz;
            } else {
                tg.slew = Math.atan2(lx, lz);
                const r = Math.max(PORT.mediumReachMin, Math.min(PORT.mediumReachMax, Math.hypot(lx, lz)));
                tg.luff = Math.acos(Math.max(-1, Math.min(1, (r - JIB_HINGE[2]) / PORT.mediumJib)));
            }
            tg.y = y;
        };
        const placeY = (p)=>p ? this.local(p.x, p.y, p.z)[1] : SAFE;
        const turnTo = (p)=>{
            if (p) tg.yaw = angleDelta(0, p.yaw - this.craneYaw());
        };
        switch(phase){
            case 'boom-down':
                tg.raise = 0;
                raw = PORT.boomTime / (cycle / 16) / 2.2;
                break;
            case 'boom-up':
                if (this.large) {
                    tg.raise = BOOM_UP;
                    tg.trolley = TROLLEY_PARK;
                    tg.y = PORT.largeBoomY - 1.2;
                    tg.yaw = Math.PI / 2;
                } else {
                    tg.luff = LUFF_IDLE;
                    tg.slew = 0;
                    tg.y = mediumIdleY();
                    tg.yaw = 0;
                }
                raw = PORT.boomTime / (cycle / 16) / 2.2;
                break;
            case 'to-pick':
                {
                    const p = this.job?.from() ?? null;
                    over(p, SAFE);
                    turnTo(p);
                    raw = this.travelTime(tg);
                    break;
                }
            case 'down-pick':
                tg.y = placeY(this.job?.from() ?? null);
                raw = Math.abs(this.pose.y - tg.y) / 0.9 + 0.3;
                break;
            case 'grab':
            case 'let-go':
                raw = 0.7;
                break;
            case 'up-pick':
            case 'up-drop':
                tg.y = SAFE;
                raw = Math.abs(this.pose.y - SAFE) / 0.9 + 0.3;
                break;
            case 'to-drop':
                {
                    const p = this.job?.to() ?? null;
                    over(p, SAFE);
                    turnTo(p);
                    raw = this.travelTime(tg);
                    break;
                }
            case 'down-drop':
                tg.y = placeY(this.job?.to() ?? null);
                raw = Math.abs(this.pose.y - tg.y) / 0.9 + 0.3;
                break;
            case 'rest':
                if (!this.large) {
                    tg.luff = Math.max(tg.luff, 0.9);
                    tg.y = SAFE + 0.4;
                } else {
                    tg.trolley = Math.min(tg.trolley, 1.4);
                    tg.y = SAFE + 0.3;
                }
                raw = 1.6;
                break;
            default:
                raw = 0.5;
        }
        this.dur = Math.max(0.35, raw * (cycle / 16) * (this.large ? 1 : 1.25));
        this.target = tg;
    }
    travelTime(tg) {
        if (this.large) return Math.max(Math.abs(tg.travel - this.pose.travel) / 0.8, Math.abs(tg.trolley - this.pose.trolley) / 1.4, 1.2) + 0.4;
        return Math.max(Math.abs(angleDelta(this.pose.slew, tg.slew)) / 0.55, Math.abs(tg.luff - this.pose.luff) / 0.35, 1.2) + 0.4;
    }
    craneYaw() {
        return Math.atan2(this.home[8], this.home[10]);
    }
    update(dt) {
        if (this.comeAndGo(dt)) return false;
        if (this.hurt(dt)) return false;
        let finished = false;
        if (this.phase !== 'idle') {
            this.t += dt;
            const k = easeInOut(clamp01(this.t / this.dur));
            const a = this.from, b = this.target;
            const lerp = (x, y)=>x + (y - x) * k;
            this.pose.travel = lerp(a.travel, b.travel);
            this.pose.raise = lerp(a.raise, b.raise);
            this.pose.trolley = lerp(a.trolley, b.trolley);
            this.pose.slew = a.slew + angleDelta(a.slew, b.slew) * k;
            this.pose.luff = lerp(a.luff, b.luff);
            this.pose.y = lerp(a.y, b.y);
            this.pose.yaw = a.yaw + angleDelta(a.yaw, b.yaw) * k;
            if ((this.phase === 'down-pick' || this.phase === 'grab') && this.job) this.follow(this.job.from());
            if ((this.phase === 'down-drop' || this.phase === 'let-go') && this.job) this.follow(this.job.to());
            if (this.t >= this.dur) finished = this.next();
        }
        this.draw();
        return finished;
    }
    follow(p) {
        if (!p) return;
        const [lx, ly, lz] = this.local(p.x, p.y, p.z);
        const k = clamp01(this.t / this.dur);
        if (this.large) {
            this.pose.trolley += (lz - this.pose.trolley) * 0.3;
            this.pose.travel += (Math.max(this.lo, Math.min(this.hi, lx)) - this.pose.travel) * 0.3;
        } else {
            this.pose.slew += angleDelta(this.pose.slew, Math.atan2(lx, lz)) * 0.3;
        }
        if (this.phase === 'grab' || this.phase === 'let-go' || k > 0.85) this.pose.y = ly;
    }
    next() {
        const job = this.job;
        switch(this.phase){
            case 'boom-down':
                if (job) this.go('to-pick');
                else if (this.parked) this.go('boom-up');
                else this.phase = 'idle';
                return false;
            case 'to-pick':
                if (!job || !job.from()) return this.giveUp();
                this.go('down-pick');
                return false;
            case 'down-pick':
                this.go('grab');
                return false;
            case 'grab':
                {
                    const h = job?.take() ?? null;
                    if (!h) return this.giveUp();
                    this.load = h;
                    this.go('up-pick');
                    return false;
                }
            case 'up-pick':
                this.go('to-drop');
                return false;
            case 'to-drop':
                {
                    const p = job?.to();
                    if (!p) return this.giveUp();
                    const [lx, , lz] = this.local(p.x, p.y, p.z);
                    const off = this.large ? Math.hypot(Math.max(this.lo, Math.min(this.hi, lx)) - this.pose.travel, lz - this.pose.trolley) : Math.abs(angleDelta(this.pose.slew, Math.atan2(lx, lz)));
                    this.go(off > 0.25 ? 'to-drop' : 'down-drop');
                    return false;
                }
            case 'down-drop':
                this.go('let-go');
                return false;
            case 'let-go':
                if (this.load && job) job.put(this.load, {
                    ...this.loadPlace
                });
                this.load = null;
                this.go('up-drop');
                return false;
            case 'up-drop':
                this.job = null;
                this.go('rest');
                return true;
            case 'rest':
                this.phase = 'idle';
                if (this.parked) this.go('boom-up');
                return false;
            case 'boom-up':
                this.phase = 'idle';
                return false;
            default:
                this.phase = 'idle';
                return false;
        }
    }
    giveUp() {
        const job = this.job;
        this.job = null;
        job?.abandon(this.load, this.load ? {
            ...this.loadPlace
        } : null);
        this.load = null;
        this.go('rest');
        return true;
    }
    stop() {
        if (this.job) this.giveUp();
        this.parked = true;
    }
    draw() {
        const p = this.harmed ? this.harmPose() : this.pose;
        const g = this.grow;
        const C = this.large ? multiply(this.home, translation(p.travel, 0, 0)) : this.home;
        let G = g === 1 ? null : compose(this.home, [
            g,
            0,
            0,
            0,
            0,
            g,
            0,
            0,
            0,
            0,
            g,
            0,
            0,
            0,
            0,
            1
        ], this.inv);
        if (this.tilt > 1e-4) {
            const T = compose(C, translation(0, 0, RAIL), rotationX(this.tilt), translation(0, 0, -RAIL), invertAffine(C));
            G = G ? multiply(G, T) : T;
        }
        const fin = (m)=>G ? multiply(G, m) : m;
        if (this.large || G || this.wasTilted) this.frame?.setMatrix(fin(multiply(this.base, translation(this.large ? p.travel : 0, 0, 0))));
        const at = (m, h)=>h?.setMatrix(fin(m));
        let loadAt;
        if (this.large) {
            const B = PORT.largeBoomY;
            const boom = compose(C, translation(0, B, HINGE_Z), rotationX(-p.raise));
            at(boom, this.boom);
            const onBoom = p.trolley > HINGE_Z;
            const trolley = onBoom ? compose(boom, translation(0, 0, p.trolley - HINGE_Z)) : compose(C, translation(0, B, p.trolley));
            at(trolley, this.trolleyH);
            const tp = transformPoint(trolley, [
                0,
                -0.12,
                0
            ]);
            const spreaderTop = p.y + PORT.boxH + 0.17;
            const ss = transformPoint(C, [
                0,
                spreaderTop,
                p.trolley
            ]);
            const len = Math.max(0.05, tp[1] - ss[1]);
            const yawC = this.craneYaw();
            at(compose(translation(tp[0], tp[1], tp[2]), rotationY(yawC), scaleY(len)), this.ropes);
            const spreader = compose(translation(ss[0], ss[1], ss[2]), rotationY(yawC + p.yaw));
            at(spreader, this.spreader);
            loadAt = compose(spreader, translation(0, -(PORT.boxH + 0.17), 0));
            const L = PORT.largeOut + 1.0 - HINGE_Z;
            this.stays.forEach((h, i)=>{
                const s = i === 0 ? 1 : -1;
                const a = transformPoint(C, [
                    s * 0.24,
                    APEX_Y - 0.05,
                    APEX_Z
                ]);
                const b = transformPoint(boom, [
                    s * GIRDER_X,
                    0.16,
                    L * 0.68
                ]);
                h.setMatrix(fin(ropeMatrix(a, b)));
            });
        } else {
            const top = compose(C, translation(0, ringTop(), 0), rotationY(p.slew));
            at(top, this.top);
            const jib = compose(top, translation(JIB_HINGE[0], JIB_HINGE[1], JIB_HINGE[2]), rotationX(-p.luff));
            at(jib, this.jib);
            const head = transformPoint(jib, [
                0,
                -0.08,
                PORT.mediumJib + 0.04
            ]);
            const hookTop = p.y + PORT.boxH + 0.39;
            const hy = transformPoint(C, [
                0,
                hookTop,
                0
            ])[1];
            const len = Math.max(0.05, head[1] - hy);
            at(compose(translation(head[0], head[1], head[2]), rotationY(this.craneYaw() + p.slew), scaleY(len)), this.ropes);
            const hook = compose(translation(head[0], hy, head[2]), rotationY(this.craneYaw() + p.yaw));
            at(hook, this.hook);
            loadAt = compose(hook, translation(0, -(PORT.boxH + 0.39), 0));
            const a = transformPoint(top, MEDIUM_APEX);
            const b = transformPoint(jib, [
                0,
                0.1,
                PORT.mediumJib - 0.1
            ]);
            this.stays[0]?.setMatrix(fin(ropeMatrix(a, b)));
        }
        if (this.load) {
            this.load.setMatrix(fin(loadAt));
            this.loadPlace.x = loadAt[12];
            this.loadPlace.y = loadAt[13];
            this.loadPlace.z = loadAt[14];
        }
    }
    release() {
        for (const h of this.pieces)h.release();
        this.pieces = [];
        this.stand?.release();
        this.stand = null;
        if (this.body) this.body.setMatrix(this.base);
    }
    harmStage = 0;
    harmFire = false;
    mending = false;
    mended = 0;
    tilt = 0;
    bend = 0;
    wasTilted = false;
    falling = null;
    onCrash = null;
    get harmed() {
        return this.harmStage > 0 || this.mending || this.tilt > 1e-3 || this.bend > 1e-3;
    }
    setHarm(stage, fire, mending, progress) {
        const was = this.harmStage;
        this.harmStage = stage;
        this.harmFire = fire;
        this.mending = mending;
        this.mended = progress;
        if (stage > 0 && !mending && this.job) this.stop();
        if (stage >= 2 && !mending && was < 2 && this.tilt < 0.1 && this.falling === null) this.falling = 0;
        if (stage > 0 || mending) this.phase = 'idle';
    }
    get overAngle() {
        return this.large ? 1.42 : 1.28;
    }
    hurt(dt) {
        if (!this.harmed && this.falling === null) {
            if (this.wasTilted) {
                this.wasTilted = false;
                this.tilt = this.bend = 0;
                this.pose = this.idlePose();
                this.phase = 'idle';
                this.frame?.setMatrix(this.large ? multiply(this.base, translation(this.pose.travel, 0, 0)) : this.base);
                this.draw();
            }
            return false;
        }
        this.wasTilted = true;
        const over = this.harmStage >= 2 ? this.overAngle * (this.mending ? 1 - this.mended : 1) : 0;
        if (this.falling !== null) {
            this.falling += dt;
            const k = Math.min(1, this.falling / 1.1);
            this.tilt = this.overAngle * k * k;
            if (k >= 1) {
                this.falling = null;
                this.crash();
            }
        } else this.tilt += (over - this.tilt) * Math.min(1, dt * 1.5);
        const bent = this.harmStage >= 2 || this.harmStage === 1 && !this.harmFire ? this.mending ? 1 - this.mended : 1 : 0;
        this.bend += (bent - this.bend) * Math.min(1, dt * 2.5);
        const sound = this.harmStage === 0 && !this.mending;
        if (sound) {
            this.tilt += (0 - this.tilt) * Math.min(1, dt * 3);
            if (this.tilt < 0.01 && this.bend < 0.01) this.tilt = this.bend = 0;
        }
        if (this.mending && this.mended > 0.98) this.bend = this.tilt = 0;
        this.draw();
        return true;
    }
    harmPose() {
        const p = {
            ...this.pose
        };
        if (this.large) p.raise = p.raise * (1 - this.bend) - 0.3 * this.bend;
        else p.luff = p.luff * (1 - this.bend) - 0.5 * this.bend;
        return p;
    }
    crash() {
        const C = this.large ? multiply(this.home, translation(this.pose.travel, 0, 0)) : this.home;
        const T = compose(C, translation(0, 0, RAIL), rotationX(this.tilt), translation(0, 0, -RAIL));
        const h = this.large ? APEX_Y : ringTop() + 1;
        const pts = [
            0.35,
            0.65,
            1
        ].map((f)=>transformPoint(T, [
                0,
                h * f,
                0
            ]));
        if (this.large) pts.push(transformPoint(T, [
            0,
            PORT.largeBoomY,
            HINGE_Z + PORT.largeOut
        ]));
        this.onCrash?.(pts);
    }
    firePoints() {
        const C = this.large ? multiply(this.home, translation(this.pose.travel, 0, 0)) : this.home;
        const T = compose(C, translation(0, 0, RAIL), rotationX(this.tilt), translation(0, 0, -RAIL));
        return this.large ? [
            transformPoint(T, [
                0,
                PORT.largeBoomY + 0.6,
                -PORT.largeBack + 0.8
            ]),
            transformPoint(T, [
                0,
                PORT.largeBoomY - 0.5,
                0.4
            ])
        ] : [
            transformPoint(T, [
                0,
                ringTop() + 0.65,
                -0.3
            ])
        ];
    }
    grow = 1;
    arrival = null;
    leaving = null;
    stand = null;
    get frame() {
        return this.stand ?? this.body;
    }
    arrive(delay) {
        this.arrival = -delay;
        this.grow = 0;
        if (this.large) this.pose.raise = 0;
        else this.pose.luff = 0.15;
        this.phase = 'idle';
        this.draw();
    }
    get coming() {
        return this.arrival !== null || this.leaving !== null;
    }
    leave(spec) {
        this.stop();
        this.body = null;
        this.stand = this.stage.spawn({
            actor: 'port-crane',
            variant: spec.variant,
            params: {
                look: spec.look,
                off: spec.off
            }
        }, this.base);
        this.leaving = 0;
        const [x, y, z] = transformPoint(this.home, [
            0,
            0,
            0
        ]);
        const h = this.large ? APEX_Y : ringTop() + 1;
        for(let k = 0; k < 3; k++)removalPuff(this.stage, this.seed, x, y + h * (k + 0.5) / 3, z, 1.6, k + (this.large ? 10 : 20));
    }
    get gone() {
        return this.leaving !== null && this.leaving >= LEAVE_TIME;
    }
    comeAndGo(dt) {
        if (this.leaving !== null) {
            this.leaving += dt;
            this.grow = Math.max(0.001, 1 - easeIn(clamp01(this.leaving / LEAVE_TIME)));
            this.draw();
            return true;
        }
        if (this.arrival === null) return false;
        this.arrival += dt;
        if (this.arrival < 0) {
            this.grow = 0.001;
            this.draw();
            return true;
        }
        const k = this.arrival / GROW_TIME;
        this.grow = Math.max(0.001, pop(Math.min(1, k)));
        if (k >= 1) {
            this.grow = 1;
            this.arrival = null;
            this.go('boom-up');
            this.dur = 0.9;
            this.draw();
            return false;
        }
        this.draw();
        return true;
    }
}
function mediumIdleY() {
    const head = ringTop() + JIB_HINGE[1] + PORT.mediumJib * Math.sin(LUFF_IDLE) - 0.08;
    return head - 0.7 - PORT.boxH - 0.39;
}
const GROW_TIME = 0.5;
const LEAVE_TIME = 0.35;
function scaleY(s) {
    return [
        1,
        0,
        0,
        0,
        0,
        s,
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
    ];
}
export function ropeMatrix(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 1e-6;
    const yx = -dx / len, yy = -dy / len, yz = -dz / len;
    let xx = yz, xz = -yx;
    const xl = Math.hypot(xx, xz);
    if (xl < 1e-6) {
        xx = 1;
        xz = 0;
    } else {
        xx /= xl;
        xz /= xl;
    }
    const zx = 0 * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - 0 * yx;
    return [
        xx,
        0,
        xz,
        0,
        yx * len,
        yy * len,
        yz * len,
        0,
        zx,
        zy,
        zz,
        0,
        a[0],
        a[1],
        a[2],
        1
    ];
}
