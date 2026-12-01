import { isNum } from '../../../../school/activity.js';
import { clamp, inkCircle, inkLine, inkRect, inkText, INK, PALETTE, GOOD } from '../ink.js';
import { drawCaption } from '../controls.js';
import { mountScene } from '../scene.js';
import { L, T } from '../../../../school/i18n-en.js';
export const COLS = 5;
export const ROWS = 3;
export const TOWN = [
    2,
    1
];
export function weatherAt(s) {
    const [tx, ty] = TOWN;
    if (s.L[0] === tx && s.L[1] === ty) return 'rain';
    if (s.H[0] === tx && s.H[1] === ty) return 'clear';
    if (s.H[0] < tx && s.L[0] > tx) return 'westerly';
    if (s.H[0] > tx && s.L[0] < tx) return 'easterly';
    return 'calm';
}
const cell = (v)=>Array.isArray(v) && v.length === 2 && isNum(v[0], 0, COLS - 1) && isNum(v[1], 0, ROWS - 1) && Number.isInteger(v[0]) && Number.isInteger(v[1]);
function validate(p) {
    if (![
        'rain',
        'clear',
        'westerly',
        'easterly'
    ].includes(p.goal)) return 'unknown goal';
    if (!p.start || !cell(p.start.H) || !cell(p.start.L)) return 'start needs H and L cells';
    if (p.start.H[0] === p.start.L[0] && p.start.H[1] === p.start.L[1]) return 'H and L on the same square';
    if (weatherAt({
        H: p.start.H,
        L: p.start.L
    }) === p.goal) return 'it starts on the goal';
    return null;
}
function create(p) {
    const state = {
        H: [
            ...p.start.H
        ],
        L: [
            ...p.start.L
        ]
    };
    return {
        state,
        get done () {
            return weatherAt(state) === p.goal;
        },
        act (a) {
            if (a.type !== 'place' || a.token !== 'H' && a.token !== 'L' || !cell([
                a.x,
                a.y
            ])) return 'ignored';
            const other = a.token === 'H' ? state.L : state.H;
            if (other[0] === a.x && other[1] === a.y) return 'ignored';
            const mine = state[a.token];
            if (mine[0] === a.x && mine[1] === a.y) return 'ignored';
            state[a.token] = [
                a.x,
                a.y
            ];
            return 'ok';
        }
    };
}
function solve(p) {
    const [tx, ty] = TOWN;
    switch(p.goal){
        case 'rain':
            return [
                {
                    type: 'place',
                    token: 'L',
                    x: tx,
                    y: ty
                }
            ];
        case 'clear':
            return [
                {
                    type: 'place',
                    token: 'H',
                    x: tx,
                    y: ty
                }
            ];
        case 'westerly':
            return [
                {
                    type: 'place',
                    token: 'H',
                    x: 0,
                    y: 0
                },
                {
                    type: 'place',
                    token: 'L',
                    x: 4,
                    y: 2
                },
                {
                    type: 'place',
                    token: 'H',
                    x: 0,
                    y: 0
                },
                {
                    type: 'place',
                    token: 'L',
                    x: 4,
                    y: 2
                }
            ];
        default:
            return [
                {
                    type: 'place',
                    token: 'H',
                    x: 4,
                    y: 0
                },
                {
                    type: 'place',
                    token: 'L',
                    x: 0,
                    y: 2
                },
                {
                    type: 'place',
                    token: 'H',
                    x: 4,
                    y: 0
                },
                {
                    type: 'place',
                    token: 'L',
                    x: 0,
                    y: 2
                }
            ];
    }
}
const H = 300;
const NAMES = {
    rain: '下雨',
    clear: '晴天',
    westerly: '西风（从西边吹来）',
    easterly: '东风（从东边吹来）',
    calm: '没有明显的天气'
};
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '摆好高压和低压', ctx, (api)=>{
        const session = create(p);
        let top = 46;
        let held = null;
        let ptr = {
            x: 0,
            y: 0
        };
        const cur = {
            H: {
                x: -1,
                y: -1
            },
            L: {
                x: -1,
                y: -1
            }
        };
        const geo = (w)=>{
            const cs = Math.min(60, (w - 24) / COLS);
            return {
                cs,
                ox: (w - cs * COLS) / 2,
                oy: top + 4
            };
        };
        const cc = (w, x, y)=>{
            const g = geo(w);
            return {
                x: g.ox + (x + 0.5) * g.cs,
                y: g.oy + (y + 0.5) * g.cs
            };
        };
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.caption ?? '摆好高压和低压', w);
                const g = geo(w);
                const st = session.state;
                const wx = weatherAt(st);
                for(let y = 0; y < ROWS; y++){
                    for(let x = 0; x < COLS; x++){
                        c.fillStyle = (x + y) % 2 ? 'rgba(185,220,148,0.55)' : 'rgba(163,207,128,0.55)';
                        c.fillRect(g.ox + x * g.cs, g.oy + y * g.cs, g.cs, g.cs);
                    }
                }
                inkRect(c, g.ox, g.oy, g.cs * COLS, g.cs * ROWS, {
                    width: 2.6,
                    seed: 4
                });
                const tp = cc(w, TOWN[0], TOWN[1]);
                for (const [dx, dy, k] of [
                    [
                        -0.2,
                        0.12,
                        0
                    ],
                    [
                        0.18,
                        0.15,
                        1
                    ],
                    [
                        0,
                        -0.1,
                        2
                    ]
                ]){
                    const hx = tp.x + dx * g.cs;
                    const hy = tp.y + dy * g.cs;
                    inkRect(c, hx - 8, hy - 6, 16, 13, {
                        fill: PALETTE.white,
                        width: 1.6,
                        seed: 20 + k
                    });
                    c.fillStyle = PALETTE.brick;
                    c.beginPath();
                    c.moveTo(hx - 10, hy - 6);
                    c.lineTo(hx, hy - 15);
                    c.lineTo(hx + 10, hy - 6);
                    c.closePath();
                    c.fill();
                    c.strokeStyle = INK;
                    c.lineWidth = 1.4;
                    c.stroke();
                }
                for (const k of [
                    'H',
                    'L'
                ]){
                    const q = cc(w, st[k][0], st[k][1]);
                    const tgt = held === k ? {
                        x: ptr.x,
                        y: ptr.y - 10
                    } : q;
                    const o = cur[k];
                    if (o.x < 0) {
                        o.x = tgt.x;
                        o.y = tgt.y;
                    }
                    const a = 1 - Math.pow(0.0003, dt);
                    o.x += (tgt.x - o.x) * a;
                    o.y += (tgt.y - o.y) * a;
                }
                if (!api.ctx.reduceMotion) {
                    const a = cur.H;
                    const b = cur.L;
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const len = Math.hypot(dx, dy) || 1;
                    for(let i = 0; i < 7; i++){
                        const f = (t * 0.35 + i / 7) % 1;
                        const bend = Math.sin(f * Math.PI) * 14 * (i % 2 ? 1 : -1) * 0.5;
                        const x = a.x + dx * f - dy / len * bend;
                        const y = a.y + dy * f + dx / len * bend;
                        inkLine(c, x, y, x + dx / len * 12, y + dy / len * 12, {
                            width: 2.2,
                            color: 'rgba(123,150,207,0.8)',
                            seed: i,
                            wobble: 0.2
                        });
                    }
                }
                const H0 = cur.H;
                const L0 = cur.L;
                for(let r = 1; r <= 3; r++){
                    inkCircle(c, H0.x, H0.y, 12 + r * 9, {
                        width: 1.2,
                        color: 'rgba(123,150,207,0.7)',
                        seed: r
                    });
                    inkCircle(c, L0.x, L0.y, 12 + r * 9 + Math.sin(t * 2) * 1.5, {
                        width: 1.2,
                        color: 'rgba(229,107,88,0.7)',
                        seed: r + 5
                    });
                }
                inkCircle(c, H0.x, H0.y, 16, {
                    fill: PALETTE.glass,
                    width: 2.4,
                    seed: 1
                });
                inkText(c, 'H', H0.x, H0.y + 1, {
                    size: 20,
                    color: PALETTE.white
                });
                inkCircle(c, L0.x, L0.y, 16, {
                    fill: PALETTE.red,
                    width: 2.4,
                    seed: 2
                });
                inkText(c, 'L', L0.x, L0.y + 1, {
                    size: 20,
                    color: PALETTE.white
                });
                const cloud = (x, y, s)=>{
                    for (const [dx, dy, r] of [
                        [
                            -9,
                            2,
                            8
                        ],
                        [
                            0,
                            -3,
                            10
                        ],
                        [
                            10,
                            2,
                            8
                        ]
                    ])inkCircle(c, x + dx * s, y + dy * s, r * s, {
                        fill: wx === 'rain' ? '#d9dde8' : PALETTE.white,
                        width: 1.6,
                        seed: 9 + dx
                    });
                };
                if (wx === 'rain') {
                    cloud(tp.x, tp.y - g.cs * 0.28, 1.2);
                    for(let i = 0; i < 7; i++){
                        const f = (t * 1.3 + i * 0.37) % 1;
                        inkLine(c, tp.x - 22 + i * 7, tp.y - g.cs * 0.2 + f * g.cs * 0.55, tp.x - 24 + i * 7, tp.y - g.cs * 0.2 + f * g.cs * 0.55 + 7, {
                            width: 2,
                            color: PALETTE.glass,
                            seed: i,
                            wobble: 0.1
                        });
                    }
                } else if (wx === 'clear') {
                    for(let i = 0; i < 8; i++){
                        const a = i / 8 * Math.PI * 2 + t * 0.6;
                        inkLine(c, tp.x + Math.cos(a) * 14, tp.y - g.cs * 0.3 + Math.sin(a) * 14, tp.x + Math.cos(a) * 21, tp.y - g.cs * 0.3 + Math.sin(a) * 21, {
                            width: 2.2,
                            color: PALETTE.yellow,
                            seed: i,
                            wobble: 0.2
                        });
                    }
                    inkCircle(c, tp.x, tp.y - g.cs * 0.3, 10, {
                        fill: PALETTE.yellow,
                        width: 2,
                        seed: 3
                    });
                } else if (wx === 'westerly' || wx === 'easterly') {
                    const dir = wx === 'westerly' ? 1 : -1;
                    for(let i = 0; i < 4; i++){
                        const f = (t * 0.8 + i / 4) % 1;
                        const x = tp.x + dir * (f - 0.5) * g.cs * 1.2;
                        inkLine(c, x, tp.y - g.cs * 0.28 + i * 6, x + dir * 18, tp.y - g.cs * 0.28 + i * 6, {
                            width: 2.4,
                            color: 'rgba(58,47,42,0.6)',
                            seed: i,
                            wobble: 0.3
                        });
                    }
                }
                const by = g.oy + g.cs * ROWS + 14;
                inkText(c, L(`小城现在：${NAMES[wx]}`, `The town now: ${T(NAMES[wx])}`), w / 2, by, {
                    size: 15,
                    color: session.done ? GOOD : INK
                });
                inkText(c, '拖动 H（高压）和 L（低压）；风从高压吹向低压', w / 2, by + 22, {
                    size: 12,
                    color: 'rgba(58,47,42,0.65)'
                });
                inkText(c, L('北', 'N'), w - 14, g.oy + 10, {
                    size: 11,
                    color: 'rgba(58,47,42,0.5)'
                });
                inkText(c, '西 ←', g.ox + 18, by + 40, {
                    size: 11,
                    color: 'rgba(58,47,42,0.5)'
                });
                inkText(c, '→ 东', g.ox + g.cs * COLS - 18, by + 40, {
                    size: 11,
                    color: 'rgba(58,47,42,0.5)'
                });
            },
            pointer: {
                down (x, y) {
                    let best = null;
                    let bd = 30;
                    for (const k of [
                        'H',
                        'L'
                    ]){
                        const d = Math.hypot(cur[k].x - x, cur[k].y - y);
                        if (d < bd) {
                            bd = d;
                            best = k;
                        }
                    }
                    if (!best) return false;
                    held = best;
                    ptr = {
                        x,
                        y
                    };
                    return true;
                },
                move (x, y, dragging) {
                    if (dragging && held) ptr = {
                        x,
                        y
                    };
                },
                up (x, y) {
                    if (!held) return;
                    const k = held;
                    held = null;
                    const g = geo(api.stage.w);
                    const cx = clamp(Math.floor((x - g.ox) / g.cs), 0, COLS - 1);
                    const cy = clamp(Math.floor((y - 10 - g.oy) / g.cs), 0, ROWS - 1);
                    session.act({
                        type: 'place',
                        token: k,
                        x: cx,
                        y: cy
                    });
                    if (session.done) api.win(cur[k].x, cur[k].y);
                    else if (weatherAt(session.state) !== 'calm') {
                        api.miss();
                    }
                }
            }
        };
    });
}
export const weatherDraw = {
    id: 'weather-draw',
    validate,
    create,
    solve,
    mount
};
