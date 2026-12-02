import { isNum, isStrings } from '../../../../school/activity.js';
import { drawCaption, fitText } from '../controls.js';
import { inkCircle, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
import { L } from '../../../../school/i18n-en.js';
function validate(p) {
    if (!isStrings(p.items, 4) || p.items.length > 14) return 'items: 4 to 14';
    if (!Array.isArray(p.good) || p.good.length < 2 || !p.good.every((g)=>isNum(g, 0, p.items.length - 1) && Number.isInteger(g))) return 'good: 2 or more item indexes';
    if (new Set(p.good).size !== p.good.length || p.good.length >= p.items.length) return 'good must be distinct and not everything';
    if (typeof p.ask !== 'string' || p.ask.length === 0) return 'ask is needed';
    return null;
}
function create(p) {
    const state = {
        tapped: new Array(p.items.length).fill(false),
        misses: 0
    };
    return {
        state,
        get done () {
            return p.good.every((g)=>state.tapped[g]);
        },
        act (a) {
            if (a.type !== 'tap' || !Number.isInteger(a.item) || a.item < 0 || a.item >= p.items.length || state.tapped[a.item]) return 'ignored';
            if (!p.good.includes(a.item)) {
                state.misses++;
                return 'miss';
            }
            state.tapped[a.item] = true;
            return 'ok';
        }
    };
}
const solve = (p)=>p.good.map((item)=>({
            type: 'tap',
            item
        }));
const H = 292;
const LANES = 4;
export function itemAt(i, t, w) {
    const span = Math.max(10, w - 64);
    const speed = 26 + i * 7 % 5 * 9;
    const u = (i * 53 % 100 / 100 * span * 2 + t * speed) % (span * 2);
    const x = 32 + (u < span ? u : span * 2 - u);
    const y = 76 + i % LANES * 54 + Math.sin(t * 2 + i) * 6;
    return {
        x,
        y
    };
}
function mount(host, p, ctx) {
    return mountScene(host, H, p.ask, ctx, (api)=>{
        const session = create(p);
        const hop = new Array(p.items.length).fill(-1);
        const bad = new Array(p.items.length).fill(0);
        let clock = 0;
        return {
            draw (c, w, _h, dt, t) {
                clock = t;
                drawCaption(c, p.ask, w, INK);
                const st = session.state;
                const found = st.tapped.filter(Boolean).length;
                for(let l = 0; l < LANES; l++){
                    c.strokeStyle = 'rgba(58,47,42,0.08)';
                    c.lineWidth = 26;
                    c.lineCap = 'round';
                    c.beginPath();
                    c.moveTo(24, 76 + l * 54);
                    c.lineTo(w - 24, 76 + l * 54);
                    c.stroke();
                }
                p.items.forEach((it, i)=>{
                    const q = itemAt(i, t, w);
                    if (st.tapped[i]) {
                        hop[i] = hop[i] + dt;
                        const k = Math.min(1, hop[i] / 0.8);
                        c.globalAlpha = 1 - k * 0.6;
                        inkCircle(c, q.x, q.y - 30 * Math.sin(k * Math.PI * 0.5) - 8, 21, {
                            fill: '#dff1cf',
                            width: 2.2,
                            color: PALETTE.leafDark,
                            seed: i + 5
                        });
                        inkText(c, it, q.x, q.y - 30 * Math.sin(k * Math.PI * 0.5) - 7, {
                            size: 20
                        });
                        c.globalAlpha = 1;
                        return;
                    }
                    bad[i] = Math.max(0, bad[i] - dt * 2.5);
                    const sh = Math.sin(bad[i] * 30) * bad[i] * 6;
                    inkCircle(c, q.x + sh, q.y, 21, {
                        fill: bad[i] > 0 ? '#f6c9c0' : PALETTE.white,
                        width: 2,
                        seed: i + 5
                    });
                    inkText(c, it, q.x + sh, q.y + 1, {
                        size: 20
                    });
                });
                fitText(c, L(`找到 ${found} / ${p.good.length}`, `Found ${found} / ${p.good.length}`), w / 2, H - 14, w - 16, {
                    size: 16,
                    color: found === p.good.length ? PALETTE.leafDark : INK
                });
            },
            pointer: {
                down (x, y) {
                    if (session.done) return false;
                    let best = -1;
                    let bd = 28;
                    p.items.forEach((_it, i)=>{
                        if (session.state.tapped[i]) return;
                        const q = itemAt(i, clock, api.stage.w);
                        const d = Math.hypot(x - q.x, y - q.y);
                        if (d < bd) {
                            bd = d;
                            best = i;
                        }
                    });
                    if (best < 0) return false;
                    const r = session.act({
                        type: 'tap',
                        item: best
                    });
                    if (r === 'miss') {
                        bad[best] = 1;
                        api.miss();
                    } else if (r === 'ok' && session.done) {
                        const q = itemAt(best, clock, api.stage.w);
                        api.win(q.x, q.y);
                    }
                    return false;
                },
                move () {},
                up () {}
            }
        };
    });
}
export const countTap = {
    id: 'count-tap',
    validate,
    create,
    solve,
    mount
};
