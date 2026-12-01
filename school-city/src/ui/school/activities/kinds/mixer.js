import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkText, INK, PALETTE } from '../ink.js';
import { drawCaption, drawSlider, fitText, hitSlider, sliderPick } from '../controls.js';
import { mountScene } from '../scene.js';
import { L, T } from '../../../../school/i18n-en.js';
const limit = (p)=>p.mode === 'color' ? p.max ?? 3 : (p.acid ?? 0) + 3;
const count = (p)=>p.mode === 'color' ? 3 : 1;
function validate(p) {
    if (p.mode === 'color') {
        if (!isNum(p.max, 2, 4) || !Number.isInteger(p.max)) return 'max is 2 to 4';
        if (!Array.isArray(p.target) || p.target.length !== 3 || !p.target.every((v)=>isNum(v, 0, p.max) && Number.isInteger(v))) return 'target needs 3 whole numbers 0..max';
        if (p.target.every((v)=>v === 0)) return 'the target is empty';
        return null;
    }
    if (p.mode === 'titrate') return isNum(p.acid, 2, 8) && Number.isInteger(p.acid) ? null : 'acid is 2 to 8 drops';
    return 'unknown mode';
}
function create(p) {
    const state = {
        n: Array.from({
            length: count(p)
        }, ()=>0)
    };
    return {
        state,
        get done () {
            return p.mode === 'color' ? p.target.every((v, i)=>state.n[i] === v) : state.n[0] === p.acid;
        },
        act (a) {
            if (a.type !== 'set' || !Number.isInteger(a.i) || !Number.isInteger(a.n) || a.i < 0 || a.i >= state.n.length || a.n < 0 || a.n > limit(p)) return 'ignored';
            if (state.n[a.i] === a.n) return 'ignored';
            state.n[a.i] = a.n;
            return 'ok';
        }
    };
}
function solve(p) {
    return p.mode === 'color' ? p.target.map((n, i)=>({
            type: 'set',
            i,
            n
        })) : [
        {
            type: 'set',
            i: 0,
            n: p.acid
        }
    ];
}
const INKS = [
    {
        name: '青',
        rgb: [
            0,
            0.68,
            0.94
        ],
        css: '#00aeef'
    },
    {
        name: '品红',
        rgb: [
            0.93,
            0,
            0.55
        ],
        css: '#ec008c'
    },
    {
        name: '黄',
        rgb: [
            1,
            0.95,
            0
        ],
        css: '#fff200'
    }
];
function mixColor(n, max) {
    let r = 1;
    let g = 1;
    let b = 1;
    n.forEach((d, i)=>{
        const t = clamp(d / max, 0, 1) * 0.9;
        const k = INKS[i].rgb;
        r *= 1 - t * (1 - k[0]);
        g *= 1 - t * (1 - k[1]);
        b *= 1 - t * (1 - k[2]);
    });
    return [
        Math.round(r * 255),
        Math.round(g * 255),
        Math.round(b * 255)
    ];
}
const INDICATOR = [
    [
        226,
        60,
        50
    ],
    [
        240,
        130,
        55
    ],
    [
        250,
        205,
        70
    ],
    [
        120,
        195,
        90
    ],
    [
        70,
        150,
        200
    ],
    [
        100,
        90,
        190
    ]
];
const fOf = (excess)=>clamp(3 - excess * 0.9, 0, 5);
function indicator(excess) {
    const f = fOf(excess);
    const i = Math.min(4, Math.floor(f));
    const k = f - i;
    const a = INDICATOR[i];
    const b = INDICATOR[i + 1];
    return [
        a[0] + (b[0] - a[0]) * k,
        a[1] + (b[1] - a[1]) * k,
        a[2] + (b[2] - a[2]) * k
    ];
}
const css = (c3)=>`rgb(${Math.round(c3[0])},${Math.round(c3[1])},${Math.round(c3[2])})`;
const H = 290;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? (p.mode === 'color' ? '调出目标的颜色' : '把酸滴到刚好中和'), ctx, (api)=>{
        const session = create(p);
        const rows = count(p);
        const max = limit(p);
        let shown = p.mode === 'color' ? [
            255,
            255,
            255
        ] : indicator(p.acid ?? 0);
        let drag = -1;
        let drops = [];
        let prev = session.state.n.slice();
        let top = 46;
        const lpW = (w)=>Math.min(230, w * 0.6);
        const sliderBox = (w, i)=>({
                x: 14,
                y: top + 30 + i * (rows === 1 ? 0 : 56),
                w: lpW(w) - 30,
                h: 30
            });
        const set = (i, x, w)=>{
            const n = sliderPick(sliderBox(w, i), x, max);
            session.act({
                type: 'set',
                i,
                n
            });
        };
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.caption ?? (p.mode === 'color' ? '调出目标的颜色' : '把酸滴到刚好中和'), w);
                const st = session.state;
                const lp = lpW(w);
                const bx = lp + (w - lp) / 2;
                const bw = Math.min(76, (w - lp) * 0.7);
                const by = top + 56;
                const bh = 140;
                st.n.forEach((v, i)=>{
                    if (v > (prev[i] ?? 0) && !api.ctx.reduceMotion) {
                        for(let k = 0; k < Math.min(3, v - (prev[i] ?? 0)); k++)drops.push({
                            x: bx + (i - (rows - 1) / 2) * 14,
                            y: top + 8 - k * 14,
                            vy: 0,
                            color: p.mode === 'color' ? INKS[i].css : PALETTE.glass
                        });
                    }
                });
                prev = st.n.slice();
                const level = p.mode === 'color' ? 0.4 + 0.5 * st.n.reduce((s, v)=>s + v, 0) / (max * 3) : 0.5 + 0.28 * (((st.n[0] ?? 0) + (p.acid ?? 0)) / (max + (p.acid ?? 0)));
                const want = p.mode === 'color' ? mixColor(st.n, p.max ?? 3) : indicator((p.acid ?? 0) - (st.n[0] ?? 0));
                const a = 1 - Math.pow(0.004, dt);
                shown = [
                    shown[0] + (want[0] - shown[0]) * a,
                    shown[1] + (want[1] - shown[1]) * a,
                    shown[2] + (want[2] - shown[2]) * a
                ];
                const lh = bh * clamp(level, 0.2, 0.92);
                const surf = by + bh - lh;
                c.save();
                c.beginPath();
                c.roundRect(bx - bw / 2, by, bw, bh, [
                    4,
                    4,
                    14,
                    14
                ]);
                c.clip();
                c.fillStyle = css(shown);
                c.beginPath();
                c.moveTo(bx - bw / 2, surf);
                for(let x = 0; x <= bw; x += 4)c.lineTo(bx - bw / 2 + x, surf + Math.sin(t * 3 + x * 0.2) * 1.6);
                c.lineTo(bx + bw / 2, by + bh);
                c.lineTo(bx - bw / 2, by + bh);
                c.fill();
                c.restore();
                c.beginPath();
                c.roundRect(bx - bw / 2, by, bw, bh, [
                    4,
                    4,
                    14,
                    14
                ]);
                c.strokeStyle = INK;
                c.lineWidth = 2.6;
                c.stroke();
                for(let k = 1; k < 4; k++)inkLine(c, bx + bw / 2 - 12, by + bh * k / 4, bx + bw / 2, by + bh * k / 4, {
                    width: 1.4,
                    seed: k,
                    wobble: 0.3
                });
                drops = drops.filter((d)=>{
                    d.vy += 520 * dt;
                    d.y += d.vy * dt;
                    if (d.y > surf) return false;
                    inkCircle(c, d.x, d.y, 4, {
                        fill: d.color,
                        width: 1.4,
                        seed: 3
                    });
                    return true;
                });
                if (p.mode === 'color') {
                    const tg = mixColor(p.target, p.max ?? 3);
                    inkCircle(c, bx, by + bh + 18, 14, {
                        fill: css(tg),
                        width: 2.4,
                        seed: 8
                    });
                    fitText(c, '目标颜色', bx, by + bh + 40, 80, {
                        size: 12
                    });
                    st.n.forEach((v, i)=>{
                        const b = sliderBox(w, i);
                        inkCircle(c, b.x + 8, b.y - 12, 7, {
                            fill: INKS[i].css,
                            width: 1.6,
                            seed: i
                        });
                        inkText(c, `${T(INKS[i].name)}  ${v}`, b.x + 22, b.y - 12, {
                            size: 14,
                            align: 'left'
                        });
                        drawSlider(c, b, v / max, {
                            ticks: max,
                            color: INKS[i].css,
                            hot: drag === i
                        });
                    });
                } else {
                    const b = sliderBox(w, 0);
                    inkText(c, L(`碱的滴数  ${st.n[0]}`, `Drops of base  ${st.n[0]}`), b.x, b.y - 14, {
                        size: 14,
                        align: 'left'
                    });
                    drawSlider(c, b, (st.n[0] ?? 0) / max, {
                        ticks: max,
                        color: PALETTE.glass,
                        hot: drag === 0
                    });
                    const sx = 14;
                    const sw = lp - 30;
                    const sy = b.y + 74;
                    for(let i = 0; i < 20; i++){
                        c.fillStyle = css(indicator((3 - (i + 0.5) / 20 * 5) / 0.9));
                        c.fillRect(sx + sw * i / 20, sy, sw / 20 + 1, 16);
                    }
                    inkLine(c, sx, sy, sx + sw, sy, {
                        width: 2,
                        seed: 2,
                        wobble: 0.3
                    });
                    inkLine(c, sx, sy + 16, sx + sw, sy + 16, {
                        width: 2,
                        seed: 3,
                        wobble: 0.3
                    });
                    const ex = (p.acid ?? 0) - (st.n[0] ?? 0);
                    const mx = sx + sw * fOf(ex) / 5;
                    inkLine(c, mx, sy - 8, mx, sy + 24, {
                        width: 4,
                        color: INK,
                        seed: 4,
                        wobble: 0.3
                    });
                    inkText(c, '酸', sx + 6, sy + 34, {
                        size: 12
                    });
                    inkText(c, '中性', sx + sw * 0.6, sy + 34, {
                        size: 12
                    });
                    inkText(c, '碱', sx + sw - 6, sy + 34, {
                        size: 12
                    });
                }
                if (session.done) inkText(c, '✔', bx, by + bh / 2, {
                    size: 28,
                    color: GOOD
                });
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    for(let i = 0; i < rows; i++){
                        if (hitSlider(sliderBox(w, i), x, y)) {
                            drag = i;
                            set(i, x, w);
                            return true;
                        }
                    }
                    return false;
                },
                move (x, _y, dragging) {
                    if (dragging && drag >= 0) set(drag, x, api.stage.w);
                },
                up (x, y) {
                    drag = -1;
                    if (session.done) api.win(x, y);
                }
            }
        };
    });
}
export const mixer = {
    id: 'mixer',
    validate,
    create,
    solve,
    mount
};
