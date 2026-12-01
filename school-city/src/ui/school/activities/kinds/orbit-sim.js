import { isNum } from '../../../../school/activity.js';
import { GOOD, inkCircle, inkLine, inkText, INK, PALETTE } from '../ink.js';
import { drawCaption, drawSlider, fitText, hitSlider, sliderPick } from '../controls.js';
import { mountScene } from '../scene.js';
import { L } from '../../../../school/i18n-en.js';
const valid = (p, v)=>{
    if (!Number.isInteger(v)) return false;
    const n = v;
    if (p.mode === 'kepler') return n >= 1 && n <= 9;
    if (p.mode === 'moon') return n >= 0 && n < 360 && n % 45 === 0;
    return n >= 0 && n <= 3;
};
function validate(p) {
    if (p.mode !== 'kepler' && p.mode !== 'moon' && p.mode !== 'season') return 'unknown mode';
    if (!valid(p, p.target) || !valid(p, p.start)) return 'target and start are out of range for the mode';
    if (p.target === p.start) return 'it starts on the target';
    if (typeof p.caption !== 'string' || !p.caption) return 'caption is empty';
    if (p.mode === 'kepler' && !isNum(p.target, 2, 9)) return 'kepler target is 2 to 9';
    return null;
}
function create(p) {
    const state = {
        v: p.start
    };
    return {
        state,
        get done () {
            return state.v === p.target;
        },
        act (a) {
            if (a.type !== 'set' || !valid(p, a.v)) return 'ignored';
            if (state.v === a.v) return 'ignored';
            state.v = a.v;
            return 'ok';
        }
    };
}
function solve(p) {
    return [
        {
            type: 'set',
            v: p.target
        }
    ];
}
const H = 300;
const TAU = Math.PI * 2;
function sun(c, x, y, r, t) {
    for(let i = 0; i < 12; i++){
        const a = i / 12 * TAU + t * 0.3;
        inkLine(c, x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), x + Math.cos(a) * (r + 8 + i % 2 * 4), y + Math.sin(a) * (r + 8 + i % 2 * 4), {
            width: 2,
            color: PALETTE.yellow,
            seed: i,
            wobble: 0.3
        });
    }
    inkCircle(c, x, y, r, {
        fill: PALETTE.yellow,
        width: 2.4,
        seed: 5
    });
}
function moonFace(c, x, y, r, deg) {
    const th = deg / 180 * Math.PI;
    const k = Math.cos(th);
    const waxing = Math.sin(th) >= 0;
    c.save();
    c.translate(x, y);
    if (!waxing) c.scale(-1, 1);
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fillStyle = '#6d6a78';
    c.fill();
    c.clip();
    if (Math.abs(Math.sin(th)) > 0.001 || k > 0) {
        c.fillStyle = PALETTE.white;
        c.fillRect(0, -r, r, 2 * r);
        c.beginPath();
        c.ellipse(0, 0, Math.abs(k) * r, r, 0, 0, TAU);
        c.fillStyle = k > 0 ? '#6d6a78' : PALETTE.white;
        c.fill();
    }
    c.restore();
    inkCircle(c, x, y, r, {
        width: 2,
        seed: 9,
        wobble: 0.5
    });
}
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption, ctx, (api)=>{
        const session = create(p);
        let shown = p.start;
        let drag = false;
        let top = 46;
        const sliderBox = (w)=>({
                x: 24,
                y: H - 34,
                w: w - 48,
                h: 26
            });
        const cy = ()=>p.mode === 'kepler' ? 148 : top + (H - top) / 2 - 6;
        const orbitR = (a)=>12 + a * 9.8;
        const setFromPointer = (x, y)=>{
            const w = api.stage.w;
            if (p.mode === 'kepler') {
                session.act({
                    type: 'set',
                    v: Math.max(1, sliderPick(sliderBox(w), x, 9))
                });
            } else if (p.mode === 'moon') {
                const deg = Math.atan2(y - cy(), -(x - w / 2)) * 180 / Math.PI;
                session.act({
                    type: 'set',
                    v: (Math.round(deg / 45) * 45 % 360 + 360) % 360
                });
            } else {
                const deg = Math.atan2(y - cy(), x - w / 2) * 180 / Math.PI;
                session.act({
                    type: 'set',
                    v: (Math.round(((180 - deg) % 360 + 360) % 360 / 90) % 4 + 4) % 4
                });
            }
        };
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.caption, w);
                const st = session.state;
                const mid = w / 2;
                const y0 = cy();
                const done = session.done;
                if (p.mode === 'kepler') {
                    shown += (st.v - shown) * (1 - Math.pow(0.002, dt));
                    sun(c, mid, y0, 10, t);
                    for(let a = 1; a <= 9; a++){
                        c.save();
                        c.setLineDash([
                            3,
                            6
                        ]);
                        c.strokeStyle = a === 1 ? 'rgba(58,47,42,0.35)' : 'rgba(58,47,42,0.14)';
                        c.lineWidth = 1.2;
                        c.beginPath();
                        c.arc(mid, y0, orbitR(a), 0, TAU);
                        c.stroke();
                        c.restore();
                    }
                    const ea = -t * (TAU / 4);
                    inkCircle(c, mid + Math.cos(ea) * orbitR(1), y0 + Math.sin(ea) * orbitR(1), 5, {
                        fill: PALETTE.glass,
                        width: 1.6,
                        seed: 2
                    });
                    const period = Math.pow(shown, 1.5);
                    const pa = -t * (TAU / (4 * period));
                    const pr = orbitR(shown);
                    const px = mid + Math.cos(pa) * pr;
                    const py = y0 + Math.sin(pa) * pr;
                    inkCircle(c, px, py, 8, {
                        fill: done ? PALETTE.leaf : PALETTE.pink,
                        width: 2,
                        seed: 3
                    });
                    inkText(c, L(`离太阳 ${st.v} 倍日地距离，绕一圈 ${Math.round(Math.pow(st.v, 1.5) * 10) / 10} 年`, `${st.v} Earth-Sun distances out, one orbit takes ${Math.round(Math.pow(st.v, 1.5) * 10) / 10} years`), mid, H - 46, {
                        size: 13,
                        color: done ? GOOD : INK
                    });
                    drawSlider(c, sliderBox(w), (st.v - 1) / 8, {
                        ticks: 8,
                        color: PALETTE.pink,
                        hot: drag
                    });
                } else if (p.mode === 'moon') {
                    let d = st.v - shown;
                    if (d > 180) d -= 360;
                    if (d < -180) d += 360;
                    shown = (shown + d * (1 - Math.pow(0.002, dt)) + 360) % 360;
                    const R = Math.min(84, w * 0.26, (H - top) / 2 - 22);
                    const th = shown / 180 * Math.PI;
                    for(let i = 0; i < 5; i++){
                        const yy = y0 - 60 + i * 30;
                        const off = (t * 40 + i * 17) % 40 - 20;
                        inkLine(c, 8 + off, yy, 30 + off, yy, {
                            width: 2.4,
                            color: PALETTE.yellow,
                            seed: i,
                            wobble: 0.2
                        });
                    }
                    c.save();
                    c.setLineDash([
                        4,
                        6
                    ]);
                    c.strokeStyle = 'rgba(58,47,42,0.3)';
                    c.beginPath();
                    c.arc(mid, y0, R, 0, TAU);
                    c.stroke();
                    c.restore();
                    inkCircle(c, mid, y0, 18, {
                        fill: PALETTE.glass,
                        width: 2.2,
                        seed: 4
                    });
                    c.save();
                    c.beginPath();
                    c.arc(mid, y0, 18, 0, TAU);
                    c.clip();
                    c.fillStyle = 'rgba(58,47,42,0.35)';
                    c.fillRect(mid, y0 - 20, 20, 40);
                    c.restore();
                    const mx = mid - Math.cos(th) * R;
                    const my = y0 + Math.sin(th) * R;
                    inkCircle(c, mx, my, 11, {
                        fill: '#6d6a78',
                        width: 2,
                        seed: 6
                    });
                    c.save();
                    c.beginPath();
                    c.arc(mx, my, 11, 0, TAU);
                    c.clip();
                    c.fillStyle = PALETTE.white;
                    c.fillRect(mx - 12, my - 12, 12, 24);
                    c.restore();
                    inkCircle(c, mx, my, 11, {
                        width: 2,
                        seed: 6,
                        wobble: 0.4
                    });
                    if (!drag && !done) {
                        c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3);
                        inkText(c, '↻', mx + 16, my - 14, {
                            size: 18,
                            color: PALETTE.red
                        });
                        c.globalAlpha = 1;
                    }
                    moonFace(c, w - 44, top + 34, 26, shown);
                    fitText(c, '地球上看到的月亮', w - 44, top + 72, 84, {
                        size: 11
                    });
                } else {
                    let d = st.v - shown;
                    if (d > 2) d -= 4;
                    if (d < -2) d += 4;
                    shown = (shown + d * (1 - Math.pow(0.002, dt)) + 4) % 4;
                    const R = Math.min(96, w * 0.3, (H - top) / 2 - 24);
                    sun(c, mid, y0, 16, t);
                    c.save();
                    c.setLineDash([
                        4,
                        6
                    ]);
                    c.strokeStyle = 'rgba(58,47,42,0.3)';
                    c.beginPath();
                    c.arc(mid, y0, R, 0, TAU);
                    c.stroke();
                    c.restore();
                    const ang = Math.PI - shown * Math.PI / 2;
                    const ex = mid + Math.cos(ang) * R;
                    const ey = y0 + Math.sin(ang) * R;
                    const sa = Math.atan2(y0 - ey, mid - ex);
                    inkCircle(c, ex, ey, 15, {
                        fill: PALETTE.sea,
                        width: 2.2,
                        seed: 7
                    });
                    c.save();
                    c.beginPath();
                    c.arc(ex, ey, 15, 0, TAU);
                    c.clip();
                    c.fillStyle = 'rgba(58,47,42,0.38)';
                    c.translate(ex, ey);
                    c.rotate(sa + Math.PI);
                    c.fillRect(0, -16, 16, 32);
                    c.restore();
                    const tilt = 23.4 * Math.PI / 180;
                    inkLine(c, ex - Math.sin(tilt) * 22, ey + Math.cos(tilt) * 22, ex + Math.sin(tilt) * 22, ey - Math.cos(tilt) * 22, {
                        width: 2,
                        color: INK,
                        seed: 8,
                        wobble: 0.2
                    });
                    inkText(c, L('北', 'N'), ex + Math.sin(tilt) * 31, ey - Math.cos(tilt) * 31, {
                        size: 12,
                        color: PALETTE.red
                    });
                    if (!drag && !done) {
                        c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3);
                        inkText(c, '↻', ex + 22, ey + 16, {
                            size: 18,
                            color: PALETTE.red
                        });
                        c.globalAlpha = 1;
                    }
                }
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    if (p.mode === 'kepler') {
                        if (!hitSlider(sliderBox(w), x, y)) return false;
                    } else {
                        const d = Math.hypot(x - w / 2, y - cy());
                        if (d < 34) return false;
                    }
                    drag = true;
                    setFromPointer(x, y);
                    return true;
                },
                move (x, y, dragging) {
                    if (dragging && drag) setFromPointer(x, y);
                },
                up (x, y) {
                    drag = false;
                    if (session.done) api.win(x, y);
                }
            }
        };
    });
}
export const orbitSim = {
    id: 'orbit-sim',
    validate,
    create,
    solve,
    mount
};
