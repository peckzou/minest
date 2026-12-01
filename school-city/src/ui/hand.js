import { crowdOf } from '../life/doors/table.js';
import { crittersOf } from '../life/mischief/critters.js';
import { throwerOf } from '../life/mischief/thrown.system.js';
const REACH = {
    mouse: 26,
    touch: 40
};
const CLEAR = 0.9;
const FASTEST = 15;
const FLICK_MS = 110;
export function createHand(view, building = ()=>null, now = ()=>performance.now()) {
    let held = null;
    let height = 0;
    let trail = [];
    const thrower = ()=>throwerOf(view.stage);
    const under = (x, y, touch)=>{
        const reach = touch ? REACH.touch : REACH.mouse;
        let best = null;
        let bestD = reach;
        const crowd = crowdOf(view.stage);
        for (const p of crowd?.people ?? []){
            if (!p.visible || p.mode === 'home' || p.mode === 'visit' || p.mode === 'gone' || p.fade < 0.5 || p.inCloud) continue;
            if (p.mode === 'thrown' && p.tumble?.rot) continue;
            const [sx, sy] = view.worldToScreen([
                p.x,
                p.y + (p.mode === 'thrown' ? 0 : 0.2),
                p.z
            ]);
            const d = Math.hypot(sx - x, sy - y);
            if (d < bestD) {
                bestD = d;
                best = {
                    kind: 'person',
                    p
                };
            }
        }
        for (const c of crittersOf(view.stage).values()){
            if (c.quiet > 2) continue;
            const b = c.body;
            if (b && !b.upright) continue;
            const [sx, sy] = b ? view.worldToScreen([
                b.x,
                b.y,
                b.z
            ]) : view.worldToScreen([
                c.x,
                c.y + c.height * 0.5,
                c.z
            ]);
            const d = Math.hypot(sx - x, sy - y) + 4;
            if (d < bestD) {
                bestD = d;
                best = {
                    kind: 'critter',
                    c
                };
            }
        }
        return best;
    };
    const where = (h)=>{
        if (h.kind === 'building') return {
            x: 0,
            y: 0,
            z: 0
        };
        if (h.kind === 'person') return {
            x: h.p.x,
            y: h.p.y,
            z: h.p.z
        };
        const b = h.c.body;
        return b ? {
            x: b.x,
            y: b.y,
            z: b.z
        } : {
            x: h.c.x,
            y: h.c.y,
            z: h.c.z
        };
    };
    const carryPoint = (x, y)=>{
        const ray = view.screenToRay(x, y);
        const [ox, oy, oz] = ray.origin, [dx, dy, dz] = ray.dir;
        if (dy > -1e-3) return null;
        const g = thrower()?.ground;
        let h = height;
        for(let k = 0; k < 3; k++){
            const t = (h - oy) / dy;
            const px = ox + dx * t, pz = oz + dz * t;
            let top = 0;
            if (g) for (const [ax, az] of [
                [
                    0,
                    0
                ],
                [
                    0.6,
                    0
                ],
                [
                    -0.6,
                    0
                ],
                [
                    0,
                    0.6
                ],
                [
                    0,
                    -0.6
                ]
            ])top = Math.max(top, g.surface(px + ax, pz + az, 99).h);
            const want = Math.max(top + CLEAR, height);
            if (Math.abs(want - h) < 0.02) break;
            h = want;
        }
        height += (h - height) * 0.35;
        const t = (height - oy) / dy;
        return {
            x: ox + dx * t,
            y: height,
            z: oz + dz * t
        };
    };
    const setHover = (h)=>{
        const t = thrower();
        if (!t) return;
        if (!h) {
            t.hover = null;
            return;
        }
        t.hover = ()=>{
            const at = where(h);
            return {
                x: at.x,
                y: h.kind === 'person' && h.p.mode === 'thrown' ? at.y - 0.17 : at.y,
                z: at.z,
                r: h.kind === 'critter' ? Math.max(0.25, h.c.height * 1.3) : 0.32
            };
        };
    };
    const let_go = (vx, vy, vz, gentle)=>{
        const t = thrower(), h = held;
        held = null;
        trail = [];
        if (!t || !h) return;
        if (h.kind === 'building') {
            if (t.shake?.sid === h.sid) t.shake.let = true;
            return;
        }
        const opts = gentle ? {
            dizzy: 0.6,
            spin: 1
        } : {};
        if (gentle) {
            const at = where(h), g = t.ground;
            const s = g?.surface(at.x, at.z, at.y);
            if (s) {
                const y = (s.water ? 0.4 : s.h) + 0.3;
                if (h.kind === 'person') t.carry(h.p, at.x, Math.min(at.y, y), at.z);
                else t.carryCritter(h.c, at.x, Math.min(at.y, y), at.z);
            }
        }
        if (h.kind === 'person') t.fling(h.p, vx, vy, vz, opts);
        else t.flingCritter(h.c, vx, vy, vz, opts);
    };
    return {
        get holding () {
            if (held && held.kind === 'person' && held.p.mode !== 'thrown') held = null;
            if (held && held.kind === 'critter' && held.c.body?.phase !== 'held') held = null;
            if (held && held.kind === 'building' && (thrower()?.shake?.sid !== held.sid || thrower()?.shake?.let)) held = null;
            return held !== null;
        },
        hover (x, y, touch = false) {
            if (held) return true;
            const h = under(x, y, touch);
            setHover(h);
            return h !== null || building(x, y) !== null;
        },
        hoverEnd () {
            if (!held) setHover(null);
        },
        grab (x, y, touch = false) {
            const t = thrower();
            const h = under(x, y, touch);
            if (t && !h && !t.shake) {
                const sid = building(x, y);
                if (sid === null) return false;
                t.shake = {
                    sid,
                    let: false
                };
                held = {
                    kind: 'building',
                    sid
                };
                trail = [];
                setHover(null);
                navigator.vibrate?.(20);
                return true;
            }
            if (!t || !h) return false;
            const ok = h.kind === 'person' ? t.grab(h.p) : t.grabCritter(h.c);
            if (!ok) return false;
            held = h;
            height = where(h).y;
            trail = [];
            setHover(null);
            const at = carryPoint(x, y) ?? where(h);
            const lift = where(h);
            const first = {
                x: lift.x + (at.x - lift.x) * 0.3,
                y: Math.max(at.y, lift.y + 0.4),
                z: lift.z + (at.z - lift.z) * 0.3
            };
            if (h.kind === 'person') t.carry(h.p, first.x, first.y, first.z);
            else t.carryCritter(h.c, first.x, first.y, first.z);
            navigator.vibrate?.(10);
            return true;
        },
        move (x, y) {
            const t = thrower();
            if (!t || !held || held.kind === 'building') return;
            const at = carryPoint(x, y);
            if (!at) return;
            const hang = {
                x: at.x,
                y: at.y + 0.2 + (held.kind === 'critter' && held.c.height > 0.6 ? held.c.height * 0.5 : 0),
                z: at.z
            };
            if (held.kind === 'person') t.carry(held.p, hang.x, hang.y, hang.z);
            else t.carryCritter(held.c, hang.x, hang.y, hang.z);
            const ms = now();
            trail.push({
                t: ms,
                ...hang
            });
            while(trail.length > 2 && ms - trail[0].t > FLICK_MS * 2)trail.shift();
        },
        release () {
            if (!held) return;
            const ms = now();
            const recent = trail.filter((s)=>ms - s.t <= FLICK_MS);
            let vx = 0, vz = 0;
            if (recent.length >= 2) {
                const a = recent[0], b = recent[recent.length - 1];
                const dt = Math.max(16, b.t - a.t) / 1000;
                vx = (b.x - a.x) / dt;
                vz = (b.z - a.z) / dt;
            }
            const sp = Math.hypot(vx, vz);
            if (sp > FASTEST) {
                vx *= FASTEST / sp;
                vz *= FASTEST / sp;
            }
            if (sp < 0.8) let_go(0, 0, 0, false);
            else let_go(vx, 1.5 + Math.min(sp, FASTEST) * 0.18, vz, false);
        },
        drop () {
            if (held) let_go(0, 0, 0, true);
        }
    };
}
