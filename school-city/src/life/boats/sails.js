import { sailboatRig } from '../../parts/actors/boats/rig.js';
import { BOATS } from '../../style/boats.js';
import { approach, clamp01, easeInOut, lerp } from '../motion/ease.js';
import { mulInto } from '../motion/pose.js';
const THIN = 0.16;
const smooth = (t)=>{
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
};
export class Sails {
    stage;
    rig = sailboatRig();
    main;
    jib;
    mainSide = 0;
    jibSide = 0;
    want = 0;
    boom = BOATS.boomIn;
    sheet = 0.3;
    drive = 1;
    local = new Array(16).fill(0);
    world = new Array(16).fill(0);
    shown = [
        0,
        0
    ];
    constructor(stage, look, at){
        this.stage = stage;
        const spawn = (variant, side)=>stage.spawn({
                actor: 'boat-sail',
                variant,
                params: {
                    side,
                    look
                }
            }, at);
        this.main = [
            spawn('main', 1),
            spawn('main', -1)
        ];
        this.jib = [
            spawn('jib', 1),
            spawn('jib', -1)
        ];
        for (const h of [
            this.main[1],
            this.jib[1]
        ])h.setVisible(false);
        this.shown = [
            1,
            1
        ];
    }
    static swing(side) {
        return 2 * easeInOut((side + 1) / 2) - 1;
    }
    trim(step, lee, along, strength) {
        if (this.want === 0) {
            this.want = lee >= 0 ? 1 : -1;
            this.mainSide = this.jibSide = this.want;
        } else if (lee > BOATS.tackDead) this.want = 1;
        else if (lee < -BOATS.tackDead) this.want = -1;
        const rate = 2 / Math.max(0.05, BOATS.tack) * step;
        this.mainSide = approach(this.mainSide, this.want, rate);
        this.jibSide = approach(this.jibSide, this.want, rate * 1.25);
        const off = Math.acos(Math.min(1, Math.max(-1, -along)));
        const free = smooth((off - 0.6) / 2.2);
        const ease = Math.min(1, step * 2.5);
        this.boom += (lerp(BOATS.boomIn, BOATS.boomOut, free) - this.boom) * ease;
        this.sheet += (lerp(0.24, 0.85, free) - this.sheet) * ease;
        this.drive = (0.5 + 0.5 * smooth((off - 0.15) / 0.5)) * (0.78 + 0.22 * Math.min(1, strength / 0.5));
    }
    get fill() {
        const g = Sails.swing(this.mainSide);
        return Math.sign(g || 1) * Math.max(THIN, Math.abs(g)) * this.drive;
    }
    pose(hull) {
        const rig = this.rig;
        {
            const g = Sails.swing(this.mainSide);
            const which = g >= 0 ? 0 : 1;
            const angle = -this.boom * g;
            const full = Math.max(THIN, Math.abs(g)) * this.drive;
            const c = Math.cos(angle), s = Math.sin(angle);
            const m = this.local;
            m[0] = c * full;
            m[1] = 0;
            m[2] = -s * full;
            m[3] = 0;
            m[4] = 0;
            m[5] = 1;
            m[6] = 0;
            m[7] = 0;
            m[8] = s;
            m[9] = 0;
            m[10] = c;
            m[11] = 0;
            m[12] = rig.gooseneck[0];
            m[13] = rig.gooseneck[1];
            m[14] = rig.gooseneck[2];
            m[15] = 1;
            this.show(0, this.main, which);
            this.main[which].setMatrix(mulInto(this.world, hull, m));
        }
        {
            const g = Sails.swing(this.jibSide);
            const which = g >= 0 ? 0 : 1;
            const angle = -this.sheet * g;
            const full = Math.max(THIN, Math.abs(g)) * this.drive;
            const c = Math.cos(angle), s = Math.sin(angle);
            const ca = Math.cos(rig.jibSlant), sa = Math.sin(rig.jibSlant);
            const m = this.local;
            m[0] = c * full;
            m[1] = -s * sa * full;
            m[2] = -s * ca * full;
            m[3] = 0;
            m[4] = 0;
            m[5] = ca;
            m[6] = -sa;
            m[7] = 0;
            m[8] = s;
            m[9] = c * sa;
            m[10] = c * ca;
            m[11] = 0;
            m[12] = rig.jibTack[0];
            m[13] = rig.jibTack[1];
            m[14] = rig.jibTack[2];
            m[15] = 1;
            this.show(1, this.jib, which);
            this.jib[which].setMatrix(mulInto(this.world, hull, m));
        }
    }
    show(sail, pair, which) {
        const code = which + 1;
        if (this.shown[sail] === code) return;
        this.shown[sail] = code;
        pair[which].setVisible(true);
        pair[1 - which].setVisible(false);
    }
    cutAtEdge(on) {
        for (const h of [
            ...this.main,
            ...this.jib
        ])h.setParams(1, 0, 0, on ? -1 : 0);
    }
    release() {
        for (const h of [
            ...this.main,
            ...this.jib
        ])h.release();
    }
}
