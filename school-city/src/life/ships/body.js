import { lateenFrame } from '../../parts/actors/ships/sail.part.js';
import { rigOf, shipIndex } from '../../parts/actors/ships/rig.js';
import { approach, clamp01, easeInOut } from '../motion/ease.js';
import { mulInto } from '../motion/pose.js';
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
const FURLED = 0.035;
const BRACE = 0.62;
export class ShipBody {
    stage;
    kind;
    look;
    rig;
    cargo = [];
    hull;
    lost = new Set();
    sails = [];
    pennant = null;
    ensign = null;
    oars = [];
    brace = 0;
    fill = 0.6;
    swing = 0.4;
    side = 1;
    rowing = 0;
    stroke = 0;
    lower = 0;
    hinge = new Array(16).fill(0);
    hingeLocal = new Array(16).fill(0);
    local = new Array(16).fill(0);
    world = new Array(16).fill(0);
    tmp = new Array(16).fill(0);
    released = false;
    constructor(stage, kind, look, at, set = 1){
        this.stage = stage;
        this.kind = kind;
        this.look = look;
        this.rig = rigOf(kind, look);
        this.hull = stage.spawn({
            actor: kind,
            params: {
                look
            }
        }, at);
        const ship = shipIndex(kind);
        this.rig.sails.forEach((def, i)=>{
            const params = {
                ship,
                sail: i,
                look
            };
            const yard = stage.spawn({
                actor: 'ship-sail',
                variant: 'yard',
                params
            }, HIDDEN);
            const cloth = def.kind === 'square' ? [
                stage.spawn({
                    actor: 'ship-sail',
                    variant: 'cloth',
                    params
                }, HIDDEN)
            ] : [
                stage.spawn({
                    actor: 'ship-sail',
                    variant: 'cloth',
                    params: {
                        ...params,
                        side: 1
                    }
                }, HIDDEN),
                stage.spawn({
                    actor: 'ship-sail',
                    variant: 'cloth',
                    params: {
                        ...params,
                        side: -1
                    }
                }, HIDDEN)
            ];
            for (const c of cloth)c.setVisible(false);
            this.sails.push({
                yard,
                cloth,
                set,
                want: set,
                shown: -1
            });
        });
        if (this.rig.pennant) this.pennant = stage.spawn({
            actor: 'ship-flag',
            variant: 'pennant',
            params: {
                look,
                length: this.rig.pennant.length
            }
        }, HIDDEN);
        if (this.rig.ensign) this.ensign = stage.spawn({
            actor: 'ship-flag',
            variant: 'ensign',
            params: {
                look,
                length: this.rig.ensign.length
            }
        }, HIDDEN);
        if (this.rig.oars) this.oars = [
            1,
            -1
        ].map((side)=>stage.spawn({
                actor: 'ship-oars',
                params: {
                    side,
                    look
                }
            }, HIDDEN));
    }
    stow(seed, fill = 0.7) {
        const plan = this.rig.cargo;
        if (!plan || this.cargo.length) return;
        this.cargo = plan.slots.map(()=>null);
        plan.columns.forEach((col, c)=>{
            const n = Math.max(1, Math.min(col.length, Math.round((0.35 + fill * hashUnit(seed, c, 'h')) * col.length)));
            for(let k = 0; k < n; k++){
                const look = Math.floor(hashUnit(seed, c * 7 + k, 'look') * 6);
                const h = this.stage.spawn({
                    actor: 'container',
                    params: {
                        look
                    }
                }, HIDDEN);
                if (this.cut) h.setParams(1, 0, 0, -2);
                this.cargo[col[k]] = {
                    h,
                    look,
                    full: true
                };
            }
        });
    }
    setAll(want) {
        for (const s of this.sails)s.want = want;
    }
    get canvas() {
        let n = 0;
        for (const s of this.sails)n += s.set;
        return this.sails.length ? n / this.sails.length : 0;
    }
    trim(step, wind, sailTime) {
        for (const s of this.sails)s.set = approach(s.set, s.want, step / Math.max(0.05, sailTime));
        const braced = wind.along < -0.2 ? Math.sign(wind.lee || 1) * BRACE : Math.max(-BRACE, Math.min(BRACE, Math.atan2(wind.lee, Math.max(0.05, wind.along))));
        const ease = Math.min(1, step * 1.8);
        this.brace += (braced - this.brace) * ease;
        const facing = Math.sin(this.brace) * wind.lee + Math.cos(this.brace) * wind.along;
        const fill = clamp01(0.2 + 0.8 * Math.max(0, facing)) * (0.7 + 0.3 * Math.min(1, wind.strength / 0.5));
        this.fill += (Math.max(0.15, fill) - this.fill) * ease;
        if (Math.abs(wind.lee) > 0.1) this.side = wind.lee > 0 ? 1 : -1;
        const off = Math.acos(Math.max(-1, Math.min(1, -wind.along)));
        const swing = this.side * (0.25 + 0.7 * clamp01((off - 0.5) / 2));
        this.swing += (swing - this.swing) * ease;
    }
    pose(hull, downwind, scale = 1) {
        if (this.released) return;
        this.hull.setMatrix(hull);
        const rig = this.rig;
        this.sails.forEach((s, i)=>{
            const def = rig.sails[i];
            const m = this.local;
            if (def.kind === 'square') {
                const c = Math.cos(this.brace), sn = Math.sin(this.brace);
                m.fill(0);
                m[0] = c;
                m[2] = -sn;
                m[5] = 1;
                m[8] = sn;
                m[10] = c;
                m[15] = 1;
                m[12] = def.at[0];
                m[13] = def.at[1];
                m[14] = def.at[2];
                const base = this.lower > 0 ? this.hinged(def.mast, hull) : hull;
                s.yard.setMatrix(mulInto(this.world, base, m));
                const shown = s.set > FURLED ? 0 : -1;
                this.show(s, shown);
                if (shown >= 0) {
                    const k = easeInOut(clamp01(s.set));
                    m[4] = 0;
                    m[5] = k;
                    m[6] = 0;
                    m[8] = sn * this.fill;
                    m[10] = c * this.fill;
                    s.cloth[0].setMatrix(mulInto(this.world, base, m));
                }
            } else {
                const L = lateenFrame(def);
                const sw = this.swing;
                const c = Math.cos(sw), sn = Math.sin(sw);
                m.fill(0);
                m[0] = c;
                m[2] = -sn;
                m[5] = 1;
                m[8] = sn;
                m[10] = c;
                m[15] = 1;
                m[12] = def.at[0];
                m[13] = def.at[1];
                m[14] = def.at[2];
                mulInto(this.tmp, m, L);
                s.yard.setMatrix(mulInto(this.world, hull, this.tmp));
                const which = this.side > 0 ? 0 : 1;
                const shown = s.set > FURLED ? which : -1;
                this.show(s, shown);
                if (shown >= 0) {
                    const k = easeInOut(clamp01(s.set));
                    const f = Math.max(0.2, this.fill);
                    const t = this.tmp;
                    for(let r = 0; r < 3; r++){
                        t[r] = t[r] * f;
                        t[4 + r] = t[4 + r] * k;
                    }
                    s.cloth[which].setMatrix(mulInto(this.world, hull, t));
                }
            }
        });
        if (this.cargo.length) {
            const slots = rig.cargo.slots;
            this.cargo.forEach((box, i)=>{
                if (!box) return;
                const [x, y, z] = slots[i];
                const m = this.local;
                m.fill(0);
                m[0] = 1;
                m[5] = 1;
                m[10] = 1;
                m[15] = 1;
                m[12] = x;
                m[13] = y;
                m[14] = z;
                box.h.setMatrix(mulInto(this.world, hull, m));
            });
        }
        if (this.pennant) this.flag(this.pennant, rig.pennant.at, hull, downwind, scale);
        if (this.ensign) this.flag(this.ensign, rig.ensign.at, hull, downwind, scale);
        if (this.oars.length) this.poseOars(hull);
    }
    hinged(mast, hull) {
        const ms = this.rig.masts[mast];
        const a = -easeInOut(clamp01(this.lower)) * 1.45;
        const c = Math.cos(a), s = Math.sin(a);
        const y = ms.foot, z = ms.z;
        const h = this.hingeLocal;
        h.fill(0);
        h[0] = 1;
        h[5] = c;
        h[6] = s;
        h[9] = -s;
        h[10] = c;
        h[15] = 1;
        h[13] = y - (c * y - s * z);
        h[14] = z - (s * y + c * z);
        return mulInto(this.hinge, hull, h);
    }
    flag(h, at, hull, yaw, scale) {
        const x = hull[0] * at[0] + hull[4] * at[1] + hull[8] * at[2] + hull[12];
        const y = hull[1] * at[0] + hull[5] * at[1] + hull[9] * at[2] + hull[13];
        const z = hull[2] * at[0] + hull[6] * at[1] + hull[10] * at[2] + hull[14];
        const c = Math.cos(yaw) * scale, s = Math.sin(yaw) * scale;
        const m = this.local;
        m.fill(0);
        m[0] = c;
        m[2] = -s;
        m[5] = scale;
        m[8] = s;
        m[10] = c;
        m[15] = 1;
        m[12] = x;
        m[13] = y;
        m[14] = z;
        h.setMatrix(m);
    }
    poseOars(hull) {
        const o = this.rig.oars;
        const [dip, sweep] = oarStroke(this.stroke, this.rowing);
        this.oars.forEach((h, k)=>{
            const side = k === 0 ? 1 : -1;
            const px = side * o.x, py = o.y;
            const a = -side * dip;
            const c = Math.cos(a), s = Math.sin(a);
            const m = this.local;
            m.fill(0);
            m[0] = c;
            m[1] = s;
            m[2] = side * sweep;
            m[4] = -s;
            m[5] = c;
            m[6] = 0;
            m[8] = 0;
            m[9] = 0;
            m[10] = 1;
            m[15] = 1;
            m[12] = px - (m[0] * px + m[4] * py);
            m[13] = py - (m[1] * px + m[5] * py);
            m[14] = -(m[2] * px);
            h.setMatrix(mulInto(this.world, hull, m));
        });
    }
    show(s, which) {
        const i = this.sails.indexOf(s);
        if (this.lost.has(i)) which = -2;
        if (s.shown === which) return;
        s.shown = which;
        s.cloth.forEach((c, k)=>c.setVisible(k === which));
        s.yard.setVisible(which !== -2);
    }
    damage(opts) {
        if (this.released) {
            opts.hull?.release();
            return;
        }
        for (const i of opts.sails ?? [])this.lost.add(i);
        if (opts.mast !== undefined) this.rig.sails.forEach((d, i)=>d.mast === opts.mast && this.lost.add(i));
        for (const s of this.sails)s.shown = -3;
        if (opts.hull) {
            this.hull.release();
            this.hull = opts.hull;
        }
        if (opts.mast !== undefined) {
            if (this.pennant) this.pennant.setVisible(false);
        }
    }
    cut = false;
    setCut(on) {
        if (on === this.cut || this.released) return;
        this.cut = on;
        const w = on ? -2 : 0;
        const all = [
            this.hull,
            ...this.sails.flatMap((s)=>[
                    s.yard,
                    ...s.cloth
                ]),
            ...this.oars,
            ...this.cargo.flatMap((b)=>b ? [
                    b.h
                ] : [])
        ];
        for (const h of all)h.setParams(1, 0, 0, w);
        for (const h of [
            this.pennant,
            this.ensign
        ])h?.setParams(1, 0, 0, on ? -1 : 0);
    }
    release() {
        if (this.released) return;
        this.released = true;
        this.hull.release();
        for (const s of this.sails){
            s.yard.release();
            for (const c of s.cloth)c.release();
        }
        this.pennant?.release();
        this.ensign?.release();
        for (const h of this.oars)h.release();
        for (const b of this.cargo)b?.h.release();
        this.cargo = [];
    }
    get cutOff() {
        return this.cut;
    }
}
function hashUnit(seed, i, what) {
    let h = (seed ^ 0x9e3779b9) >>> 0;
    for (const c of `${i}:${what}`)h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995) >>> 0;
    return ((h ^ h >>> 15) >>> 0) / 4294967296;
}
export function oarStroke(phase, rowing) {
    const p = (phase % 1 + 1) % 1;
    const sweep = 0.42 * Math.cos(p * Math.PI * 2);
    const inWater = p < 0.5 ? Math.sin(p * Math.PI * 2) : 0;
    const lifted = p >= 0.5 ? Math.sin((p - 0.5) * Math.PI * 2) : 0;
    const dipRow = 0.2 + 0.1 * inWater - 0.16 * lifted;
    const tossed = -1.25;
    const r = clamp01(rowing);
    return [
        tossed + (dipRow - tossed) * r,
        sweep * r
    ];
}
