import { isStrings } from '../../../../school/activity.js';
import { inkCircle, inkLine, rng, PALETTE } from '../ink.js';
import { drawCaption, drawChip, estW } from '../controls.js';
import { mountScene } from '../scene.js';
import { T } from '../../../../school/i18n-en.js';
function validate(p) {
    if (!isStrings(p.stages, 3) || p.stages.length > 6) return 'stages: 3 to 6 names';
    if (p.icons !== undefined && (!isStrings(p.icons, p.stages.length) || p.icons.length !== p.stages.length)) return 'icons must match stages';
    return null;
}
function create(p) {
    const state = {
        next: 1
    };
    return {
        state,
        get done () {
            return state.next >= p.stages.length;
        },
        act (a) {
            if (a.type !== 'tap' || !Number.isInteger(a.stage) || a.stage < 0 || a.stage >= p.stages.length) return 'ignored';
            if (state.next >= p.stages.length || a.stage < state.next) return 'ignored';
            if (a.stage !== state.next) return 'miss';
            state.next++;
            return 'ok';
        }
    };
}
function solve(p) {
    return p.stages.slice(1).map((_, i)=>({
            type: 'tap',
            stage: i + 1
        }));
}
export function ringSlots(n, seed) {
    const r = rng(seed * 13 + n);
    const rest = Array.from({
        length: n - 1
    }, (_, i)=>i + 1);
    for(let i = rest.length - 1; i > 0; i--){
        const j = Math.floor(r() * (i + 1));
        [rest[i], rest[j]] = [
            rest[j],
            rest[i]
        ];
    }
    const slot = new Array(n).fill(0);
    rest.forEach((stage, i)=>{
        slot[stage] = i + 1;
    });
    let tries = 0;
    while(tries++ < 40 && Array.from({
        length: n - 1
    }, (_, i)=>(slot[i + 1] - slot[i] + n) % n).every((d)=>d === 1)){
        const a = 1 + Math.floor(r() * (n - 1));
        const b = 1 + Math.floor(r() * (n - 1));
        [slot[a], slot[b]] = [
            slot[b],
            slot[a]
        ];
    }
    return slot;
}
const H = 300;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '按顺序点一圈', ctx, (api)=>{
        const session = create(p);
        const n = p.stages.length;
        const slot = ringSlots(n, p.stages[0].length + n);
        let top = 46;
        let bad = -1;
        let badT = 0;
        const widths = p.stages.map((s)=>Math.min(100, Math.max(70, Math.round(estW(s, 14)) + 40)));
        const pos = (w, i)=>{
            const a = -Math.PI / 2 + slot[i] / n * Math.PI * 2;
            const rx = Math.min(135, w / 2 - 60);
            const ry = (H - top - 50) / 2;
            return {
                x: w / 2 + Math.cos(a) * rx,
                y: top + 24 + ry + Math.sin(a) * ry
            };
        };
        const label = (i)=>`${p.icons?.[i] ?? ''} ${T(p.stages[i])}`.trim();
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.caption ?? '按顺序点一圈', w);
                const st = session.state;
                badT = Math.max(0, badT - dt * 3);
                for(let i = 0; i < Math.min(st.next, n); i++){
                    const j = (i + 1) % n;
                    if (j !== 0 && j >= st.next) break;
                    const a = pos(w, i);
                    const b = pos(w, j);
                    inkLine(c, a.x, a.y, b.x, b.y, {
                        width: 3,
                        color: PALETTE.leafDark,
                        seed: i + 5,
                        wobble: 0.8
                    });
                    for(let k = 0; k < 3; k++){
                        const f = (t * 0.6 + k / 3) % 1;
                        inkCircle(c, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 3.4, {
                            fill: PALETTE.glass,
                            width: 1.2,
                            seed: k
                        });
                    }
                    const ang = Math.atan2(b.y - a.y, b.x - a.x);
                    const mx = (a.x + b.x) / 2;
                    const my = (a.y + b.y) / 2;
                    c.fillStyle = PALETTE.leafDark;
                    c.beginPath();
                    c.moveTo(mx + Math.cos(ang) * 8, my + Math.sin(ang) * 8);
                    c.lineTo(mx + Math.cos(ang + 2.5) * 8, my + Math.sin(ang + 2.5) * 8);
                    c.lineTo(mx + Math.cos(ang - 2.5) * 8, my + Math.sin(ang - 2.5) * 8);
                    c.closePath();
                    c.fill();
                }
                p.stages.forEach((_s, i)=>{
                    const q = pos(w, i);
                    const lit = i < st.next;
                    const shake = bad === i ? Math.sin(badT * 30) * badT * 7 : 0;
                    if (!lit && !session.done && i > 0) {
                        const bob = Math.sin(t * 3 + i) * 1.5;
                        drawChip(c, q.x + shake, q.y + bob, widths[i], label(i), {
                            h: 32
                        });
                    } else {
                        drawChip(c, q.x, q.y, widths[i], label(i), {
                            h: 32,
                            good: true,
                            fill: i === 0 ? PALETTE.yellow : '#eaf6dc'
                        });
                    }
                });
                if (!session.done) {
                    const q = pos(w, 0);
                    c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 4);
                    inkCircle(c, q.x - widths[0] / 2 - 10, q.y, 5, {
                        fill: PALETTE.red,
                        width: 1,
                        seed: 1
                    });
                    c.globalAlpha = 1;
                } else {
                    for(let k = 0; k < 6; k++){
                        const u = (t * 0.25 + k / 6) % 1;
                        const seg = Math.floor(u * n);
                        const f = u * n - seg;
                        const a = pos(w, seg);
                        const b = pos(w, (seg + 1) % n);
                        inkCircle(c, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 4, {
                            fill: PALETTE.yellow,
                            width: 1.4,
                            seed: k
                        });
                    }
                }
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    for(let i = 1; i < n; i++){
                        const q = pos(w, i);
                        if (Math.abs(x - q.x) <= widths[i] / 2 + 4 && Math.abs(y - q.y) <= 22) {
                            const r = session.act({
                                type: 'tap',
                                stage: i
                            });
                            if (r === 'miss') {
                                bad = i;
                                badT = 1;
                                api.miss();
                            } else if (r === 'ok' && session.done) api.win(q.x, q.y);
                            return false;
                        }
                    }
                    return false;
                },
                move () {},
                up () {}
            }
        };
    });
}
export const cycleOrder = {
    id: 'cycle-order',
    validate,
    create,
    solve,
    mount
};
