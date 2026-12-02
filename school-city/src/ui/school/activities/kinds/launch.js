import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkRect, inkText, INK, PALETTE, BAD } from '../ink.js';
import { mountScene } from '../scene.js';
export function rangeOf(g, angle, power) {
    return power * power * Math.sin(2 * angle * Math.PI / 180) / g;
}
const hits = (p, range)=>Math.abs(range - p.distance) <= p.width / 2 + 1e-9;
const ANGLES = {
    min: 5,
    max: 85
};
function validate(p) {
    if (!isNum(p.g, 0.1, 30) || !isNum(p.distance, 5, 500) || !isNum(p.width, 1, 100) || !isNum(p.maxPower, 5, 200)) return 'g, distance, width and maxPower must be numbers in range';
    if (p.width >= p.distance) return 'the target is wider than its distance';
    return solve(p).length ? null : 'no whole angle and power reaches the target';
}
function create(p) {
    const state = {
        tries: 0,
        last: null
    };
    let done = false;
    return {
        state,
        get done () {
            return done;
        },
        act (a) {
            if (a.type !== 'fire' || !Number.isInteger(a.angle) || !Number.isInteger(a.power) || a.angle < ANGLES.min || a.angle > ANGLES.max || a.power < 1 || a.power > p.maxPower) return 'ignored';
            const range = rangeOf(p.g, a.angle, a.power);
            state.tries++;
            state.last = {
                angle: a.angle,
                power: a.power,
                range
            };
            if (hits(p, range)) {
                done = true;
                return 'ok';
            }
            return 'miss';
        }
    };
}
function solve(p) {
    let best = null;
    let err = Infinity;
    for(let angle = ANGLES.min; angle <= ANGLES.max; angle++){
        for(let power = 1; power <= p.maxPower; power++){
            const e = Math.abs(rangeOf(p.g, angle, power) - p.distance);
            if (e < err) {
                err = e;
                best = {
                    type: 'fire',
                    angle,
                    power
                };
            }
        }
    }
    return best && err <= p.width / 2 ? [
        best
    ] : [];
}
function mount(host, p, ctx) {
    const H = 240;
    return mountScene(host, H, p.caption ?? 'launch', ctx, (api)=>{
        const session = create(p);
        const worldW = p.distance * 1.4;
        const ground = H - 40;
        const origin = ()=>[
                34,
                ground - 8
            ];
        const scale = (w)=>(w - 34 - 24) / worldW;
        let aim = {
            angle: 45,
            power: Math.round(p.maxPower / 2)
        };
        let pulling = false;
        let shot = null;
        let landed = null;
        const trail = [];
        const maxPull = 120;
        let missText = '';
        const aimFrom = (x, y)=>{
            const [ox, oy] = origin();
            const dx = ox - x;
            const dy = y - oy;
            aim = {
                angle: clamp(Math.round(Math.atan2(dy, dx) * 180 / Math.PI), ANGLES.min, ANGLES.max),
                power: clamp(Math.round(Math.hypot(dx, dy) / maxPull * p.maxPower), 1, p.maxPower)
            };
        };
        const pos = (w, angle, power, time)=>{
            const [ox, oy] = origin();
            const s = scale(w);
            const a = angle * Math.PI / 180;
            return [
                ox + power * Math.cos(a) * time * s,
                oy - (power * Math.sin(a) * time - 0.5 * p.g * time * time) * s
            ];
        };
        const fire = ()=>{
            if (shot) return;
            const { angle, power } = aim;
            const flight = 2 * power * Math.sin(angle * Math.PI / 180) / p.g;
            session.act({
                type: 'fire',
                angle,
                power
            });
            shot = {
                t: 0,
                dur: api.ctx.reduceMotion ? 0.4 : clamp(0.9 + flight * 0.12, 1.1, 2.4),
                angle,
                power,
                range: rangeOf(p.g, angle, power),
                hit: session.done
            };
            trail.length = 0;
            landed = null;
        };
        return {
            draw (c, w, _h, dt, t) {
                const s = scale(w);
                const [ox, oy] = origin();
                c.fillStyle = '#b9dc94';
                c.fillRect(0, ground, w, H - ground);
                inkLine(c, 0, ground, w, ground, {
                    seed: 2,
                    width: 2.4,
                    wobble: 2
                });
                const tx0 = ox + (p.distance - p.width / 2) * s;
                const tx1 = ox + (p.distance + p.width / 2) * s;
                c.fillStyle = landed?.ok ? GOOD : PALETTE.red;
                c.globalAlpha = 0.85;
                c.fillRect(tx0, ground - 5, tx1 - tx0, 10);
                c.globalAlpha = 1;
                inkRect(c, tx0, ground - 5, tx1 - tx0, 10, {
                    seed: 9,
                    width: 2
                });
                const bob = api.ctx.reduceMotion ? 0 : Math.sin(t * 3) * 2;
                inkText(c, '🎯', (tx0 + tx1) / 2, ground - 22 + bob, {
                    size: 20
                });
                inkText(c, `${p.distance} m`, (tx0 + tx1) / 2, ground + 22, {
                    size: 12
                });
                if (p.place) inkText(c, p.place, w - 12, 14, {
                    size: 12,
                    align: 'right',
                    weight: 600
                });
                inkText(c, `g = ${p.g} m/s²`, w - 12, 30, {
                    size: 12,
                    align: 'right',
                    weight: 600,
                    color: 'rgba(58,47,42,0.7)'
                });
                const stepM = p.distance >= 100 ? 50 : p.distance >= 40 ? 10 : 5;
                for(let m = stepM; m < worldW; m += stepM){
                    inkLine(c, ox + m * s, ground, ox + m * s, ground + 6, {
                        seed: 20 + m,
                        width: 1.4
                    });
                }
                const a = aim.angle * Math.PI / 180;
                const recoil = shot && shot.t < 0.15 ? 5 * (1 - shot.t / 0.15) : 0;
                inkLine(c, ox - Math.cos(a) * recoil, oy + Math.sin(a) * recoil, ox + Math.cos(a) * 34 - Math.cos(a) * recoil, oy - Math.sin(a) * 34 + Math.sin(a) * recoil, {
                    seed: 31,
                    width: 9,
                    color: PALETTE.metal,
                    wobble: 0.8
                });
                inkCircle(c, ox, oy + 2, 12, {
                    seed: 32,
                    fill: PALETTE.wood,
                    width: 2.2
                });
                if (pulling) {
                    const len = aim.power / p.maxPower * maxPull;
                    const fx = ox - Math.cos(a) * len;
                    const fy = oy + Math.sin(a) * len;
                    inkLine(c, ox, oy, fx, fy, {
                        seed: 40,
                        width: 2,
                        color: 'rgba(58,47,42,0.45)'
                    });
                    inkCircle(c, fx, fy, 7, {
                        seed: 41,
                        fill: PALETTE.yellow,
                        width: 2
                    });
                    for(let k = 1; k <= 4; k++){
                        const [qx, qy] = pos(w, aim.angle, aim.power, k * 0.12);
                        c.fillStyle = INK;
                        c.beginPath();
                        c.arc(qx, qy, 2.6, 0, Math.PI * 2);
                        c.fill();
                    }
                }
                inkText(c, `${aim.angle}°  ${aim.power} m/s`, 14, 16, {
                    size: 13,
                    align: 'left'
                });
                if (shot) {
                    shot.t += dt;
                    const k = clamp(shot.t / shot.dur, 0, 1);
                    const flight = 2 * shot.power * Math.sin(shot.angle * Math.PI / 180) / p.g;
                    const [bx, by] = pos(w, shot.angle, shot.power, flight * k);
                    trail.push([
                        bx,
                        by
                    ]);
                    if (trail.length > 60) trail.shift();
                    if (k >= 1) {
                        landed = {
                            x: bx,
                            ok: shot.hit,
                            t: 0
                        };
                        const ok = shot.hit;
                        const range = shot.range;
                        shot = null;
                        if (ok) api.win(bx, ground - 14);
                        else {
                            api.miss();
                            missText = `${Number(range.toFixed(1))} m`;
                        }
                    }
                }
                trail.forEach(([qx, qy], i)=>{
                    c.fillStyle = `rgba(58,47,42,${i / trail.length * 0.5})`;
                    c.beginPath();
                    c.arc(qx, qy, 2.2, 0, Math.PI * 2);
                    c.fill();
                });
                if (shot) {
                    const last = trail[trail.length - 1];
                    if (last) inkCircle(c, last[0], last[1], 6, {
                        seed: 55,
                        fill: PALETTE.red,
                        width: 2
                    });
                }
                if (landed) {
                    landed.t += dt;
                    const ring = clamp(landed.t / 0.5, 0, 1);
                    c.globalAlpha = 1 - ring;
                    inkCircle(c, landed.x, ground, 6 + ring * 18, {
                        seed: 60,
                        width: 2,
                        color: landed.ok ? GOOD : BAD
                    });
                    c.globalAlpha = 1;
                    if (!landed.ok) inkText(c, missText, landed.x, ground - 16 - ring * 6, {
                        size: 12,
                        color: BAD
                    });
                }
            },
            pointer: {
                down (x, y) {
                    const [ox, oy] = origin();
                    if (shot || Math.hypot(x - ox, y - oy) > 150) return false;
                    pulling = true;
                    aimFrom(x, y);
                    return true;
                },
                move (x, y, dragging) {
                    if (!dragging || !pulling) return;
                    aimFrom(x, y);
                },
                up () {
                    if (!pulling) return;
                    pulling = false;
                    fire();
                }
            }
        };
    });
}
export const launch = {
    id: 'launch',
    validate,
    create,
    solve,
    mount
};
