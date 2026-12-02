import { isNum } from '../../../../school/activity.js';
import { drawCaption, fitText } from '../controls.js';
import { easeInOut, inkCircle, inkLine, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
import { inkButton, inBox } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
const tolOf = (p)=>p.tol ?? 12;
export const angleDiff = (a, b)=>{
    const d = Math.abs(((a - b) % 360 + 360) % 360);
    return d > 180 ? 360 - d : d;
};
function validate(p) {
    if (!Array.isArray(p.legs) || p.legs.length < 2 || p.legs.length > 5 || !p.legs.every((b)=>isNum(b, 0, 359))) return 'legs: 2 to 5 bearings from 0 to 359';
    if (p.tol !== undefined && !isNum(p.tol, 5, 30)) return 'tol: 5 to 30';
    return null;
}
function create(p) {
    const state = {
        leg: 0,
        misses: 0
    };
    return {
        state,
        get done () {
            return state.leg >= p.legs.length;
        },
        act (a) {
            if (a.type !== 'sail' || !isNum(a.heading) || state.leg >= p.legs.length) return 'ignored';
            if (angleDiff(a.heading, p.legs[state.leg]) > tolOf(p)) {
                state.misses++;
                return 'miss';
            }
            state.leg++;
            return 'ok';
        }
    };
}
const solve = (p)=>p.legs.map((heading)=>({
            type: 'sail',
            heading
        }));
const H = 300;
const SEA_BOTTOM = 190;
const R = 56;
const rad = (deg)=>deg * Math.PI / 180;
function mount(host, p, ctx) {
    const cap = p.caption ?? '转动罗盘，驶向浮标';
    return mountScene(host, H, cap, ctx, (api)=>{
        const session = create(p);
        let heading = 0;
        let dialDrag = false;
        let shown = 0;
        let phase = 'idle';
        let phaseT = 0;
        let sailHeading = 0;
        let flow = 0;
        const dial = (w)=>({
                x: w / 2 - 20,
                y: 248,
                r: 40
            });
        const btn = (w)=>({
                x: w / 2 + 40,
                y: 232,
                w: 80,
                h: 34
            });
        const headingAt = (x, y)=>{
            const d = dial(api.stage.w);
            const deg = Math.atan2(x - d.x, -(y - d.y)) * 180 / Math.PI;
            return Math.round((deg + 360) / 5) * 5 % 360;
        };
        return {
            draw (c, w, _h, dt, t) {
                const top = drawCaption(c, cap, w, INK);
                const cx = w / 2;
                const cy = top + (SEA_BOTTOM - top) / 2 + 2;
                c.fillStyle = PALETTE.sea;
                c.fillRect(8, top, w - 16, SEA_BOTTOM - top);
                c.save();
                c.beginPath();
                c.rect(8, top, w - 16, SEA_BOTTOM - top);
                c.clip();
                flow += dt * (phase === 'idle' ? 12 : 60);
                for(let r = 0; r < 6; r++){
                    for(let k = 0; k < 7; k++){
                        const x = ((k * 70 + r * 31 - flow * (r % 2 ? 1 : 0.6)) % (w + 70) + (w + 70)) % (w + 70) - 20;
                        const y = top + 12 + r * 24 + k % 2 * 8;
                        inkLine(c, x, y, x + 14, y + Math.sin(t * 2 + k) * 2, {
                            width: 1.6,
                            color: 'rgba(253,250,243,0.9)',
                            seed: r * 9 + k,
                            wobble: 0.6
                        });
                    }
                }
                phaseT += dt;
                let off = {
                    x: 0,
                    y: 0
                };
                const bearing = p.legs[Math.min(shown, p.legs.length - 1)];
                const bx = cx + Math.sin(rad(bearing)) * R;
                const by = cy - Math.cos(rad(bearing)) * R;
                if (phase === 'go') {
                    const k = easeInOut(phaseT / 1.2);
                    off = {
                        x: (bx - cx) * k,
                        y: (by - cy) * k
                    };
                    if (phaseT >= 1.2) {
                        phase = 'idle';
                        shown++;
                        off = {
                            x: 0,
                            y: 0
                        };
                        if (session.done) api.win(cx, cy);
                    }
                } else if (phase === 'out' || phase === 'back') {
                    const k = easeInOut(Math.min(1, phaseT / 0.8));
                    const dist = (phase === 'out' ? k : 1 - k) * R * 0.8;
                    off = {
                        x: Math.sin(rad(sailHeading)) * dist,
                        y: -Math.cos(rad(sailHeading)) * dist
                    };
                    if (phaseT >= 0.8) {
                        if (phase === 'out') {
                            phase = 'back';
                            phaseT = 0;
                        } else phase = 'idle';
                    }
                }
                if (shown < p.legs.length) {
                    if (shown === p.legs.length - 1) {
                        inkLine(c, bx, by + 14, bx, by - 14, {
                            width: 8,
                            color: PALETTE.white,
                            seed: 2,
                            wobble: 0.3
                        });
                        inkLine(c, bx, by - 3, bx, by - 8, {
                            width: 8,
                            color: PALETTE.red,
                            seed: 3,
                            wobble: 0.2
                        });
                        const a0 = Math.sin(t * 2.4) * 0.6;
                        c.fillStyle = 'rgba(255,217,110,0.5)';
                        c.beginPath();
                        c.moveTo(bx, by - 16);
                        c.lineTo(bx + Math.cos(a0) * 60, by - 26 + Math.sin(a0) * 14);
                        c.lineTo(bx + Math.cos(a0) * 60, by - 6 + Math.sin(a0) * 14);
                        c.closePath();
                        c.fill();
                    } else {
                        inkCircle(c, bx, by + Math.sin(t * 3) * 2, 8, {
                            fill: PALETTE.red,
                            width: 2,
                            seed: 7
                        });
                        inkLine(c, bx, by - 6, bx, by - 20, {
                            width: 2,
                            seed: 8,
                            wobble: 0.2
                        });
                    }
                }
                c.save();
                c.translate(cx + off.x, cy + off.y + Math.sin(t * 3) * 1.6);
                if (phase !== 'idle') c.rotate(Math.sin(t * 6) * 0.08);
                c.fillStyle = PALETTE.brick;
                c.beginPath();
                c.moveTo(-14, 0);
                c.lineTo(14, 0);
                c.lineTo(9, 9);
                c.lineTo(-9, 9);
                c.closePath();
                c.fill();
                c.strokeStyle = INK;
                c.lineWidth = 2;
                c.stroke();
                inkLine(c, 0, 0, 0, -22, {
                    width: 2,
                    seed: 11,
                    wobble: 0.2
                });
                c.fillStyle = PALETTE.white;
                c.beginPath();
                c.moveTo(1, -21);
                c.lineTo(15, -4);
                c.lineTo(1, -4);
                c.closePath();
                c.fill();
                c.stroke();
                c.restore();
                inkText(c, '北 ↑', w - 34, top + 14, {
                    size: 12
                });
                c.restore();
                c.strokeStyle = INK;
                c.lineWidth = 2;
                c.strokeRect(8, top, w - 16, SEA_BOTTOM - top);
                const d = dial(w);
                inkCircle(c, d.x, d.y, d.r, {
                    fill: PALETTE.white,
                    width: 2.4,
                    seed: 21
                });
                for(let a = 0; a < 360; a += 30){
                    const r0 = a % 90 === 0 ? d.r - 9 : d.r - 5;
                    inkLine(c, d.x + Math.sin(rad(a)) * r0, d.y - Math.cos(rad(a)) * r0, d.x + Math.sin(rad(a)) * d.r, d.y - Math.cos(rad(a)) * d.r, {
                        width: 1.4,
                        seed: a,
                        wobble: 0.1
                    });
                }
                for (const [a, s] of [
                    [
                        0,
                        L('北', 'N')
                    ],
                    [
                        90,
                        L('东', 'E')
                    ],
                    [
                        180,
                        L('南', 'S')
                    ],
                    [
                        270,
                        L('西', 'W')
                    ]
                ])inkText(c, s, d.x + Math.sin(rad(a)) * (d.r - 17), d.y - Math.cos(rad(a)) * (d.r - 17), {
                    size: 12
                });
                inkLine(c, d.x - Math.sin(rad(heading)) * 10, d.y + Math.cos(rad(heading)) * 10, d.x + Math.sin(rad(heading)) * (d.r - 6), d.y - Math.cos(rad(heading)) * (d.r - 6), {
                    width: 4,
                    color: PALETTE.red,
                    seed: 5,
                    wobble: 0.2
                });
                inkCircle(c, d.x, d.y, 4, {
                    fill: INK,
                    width: 1,
                    seed: 6
                });
                fitText(c, L(`航向 ${heading}°`, `Heading ${heading}°`), Math.max(44, d.x - d.r - 40), d.y - 4, 80, {
                    size: 15
                });
                inkButton(c, btn(w), '出航', {
                    off: phase !== 'idle' || session.done
                });
                fitText(c, `${Math.min(shown, p.legs.length)} / ${p.legs.length}`, btn(w).x + 40, 282, 70, {
                    size: 12
                });
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    if (phase !== 'idle' || session.done) return false;
                    if (inBox(btn(w), x, y)) {
                        const r = session.act({
                            type: 'sail',
                            heading
                        });
                        sailHeading = heading;
                        phaseT = 0;
                        if (r === 'ok') phase = 'go';
                        else if (r === 'miss') {
                            phase = 'out';
                            api.miss();
                        }
                        return false;
                    }
                    const d = dial(w);
                    if (Math.hypot(x - d.x, y - d.y) <= d.r + 14) {
                        dialDrag = true;
                        heading = headingAt(x, y);
                        return true;
                    }
                    return false;
                },
                move (x, y, dragging) {
                    if (dragging && dialDrag) heading = headingAt(x, y);
                },
                up () {
                    dialDrag = false;
                }
            }
        };
    });
}
export const lighthouseSail = {
    id: 'lighthouse-sail',
    validate,
    create,
    solve,
    mount
};
