import { isNum } from '../../../../school/activity.js';
import { drawCaption, fitText } from '../controls.js';
import { clamp, inkCircle, inkLine, inkRect, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
const SHAPES = [
    'circle',
    'square',
    'drop',
    'leaf',
    'star'
];
const COLOR_NAMES = [
    '红',
    '黄',
    '蓝',
    '白'
];
const POT = [
    PALETTE.red,
    PALETTE.yellow,
    '#3d6fd0',
    PALETTE.white
];
function validate(p) {
    if (!Array.isArray(p.regions) || p.regions.length < 1 || p.regions.length > 4) return 'regions: 1 to 4';
    for (const r of p.regions){
        if (typeof r?.name !== 'string' || !SHAPES.includes(r.shape)) return `each region needs a name and a shape of ${SHAPES.join(' ')}`;
        if (!Array.isArray(r.mix) || r.mix.length !== 4 || !r.mix.every((n)=>isNum(n, 0, 4) && Number.isInteger(n))) return `${r.name}: mix is four counts of 0 to 4`;
        const sum = r.mix[0] + r.mix[1] + r.mix[2] + r.mix[3];
        if (sum < 2 || sum > 4) return `${r.name}: a mix is 2 to 4 dabs`;
    }
    return null;
}
const same = (a, b)=>a.every((v, i)=>v === b[i]);
function create(p) {
    const state = {
        counts: p.regions.map(()=>[
                0,
                0,
                0,
                0
            ]),
        misses: 0
    };
    return {
        state,
        get done () {
            return p.regions.every((r, i)=>same(r.mix, state.counts[i]));
        },
        act (a) {
            if (a.type !== 'dab' || !Number.isInteger(a.region) || a.region < 0 || a.region >= p.regions.length || !Number.isInteger(a.color) || a.color < 0 || a.color > 3) return 'ignored';
            const have = state.counts[a.region];
            const want = p.regions[a.region].mix;
            if (same(have, want)) return 'ignored';
            if (have[a.color] >= want[a.color]) {
                state.counts[a.region] = [
                    0,
                    0,
                    0,
                    0
                ];
                state.misses++;
                return 'miss';
            }
            have[a.color] = have[a.color] + 1;
            return 'ok';
        }
    };
}
const solve = (p)=>p.regions.flatMap((r, region)=>r.mix.flatMap((n, color)=>Array.from({
                length: n
            }, ()=>({
                    type: 'dab',
                    region,
                    color
                }))));
const CORNERS = {
    '000': [
        253,
        250,
        243
    ],
    '100': [
        224,
        69,
        58
    ],
    '010': [
        255,
        209,
        46
    ],
    '001': [
        61,
        111,
        208
    ],
    '110': [
        245,
        138,
        38
    ],
    '011': [
        78,
        168,
        90
    ],
    '101': [
        138,
        86,
        184
    ],
    '111': [
        107,
        74,
        54
    ]
};
export function mixColor(m) {
    const top = Math.max(m[0], m[1], m[2]);
    const f = top === 0 ? [
        0,
        0,
        0
    ] : [
        m[0] / top,
        m[1] / top,
        m[2] / top
    ];
    const rgb = [
        0,
        0,
        0
    ];
    for (const key of Object.keys(CORNERS)){
        const wgt = [
            0,
            1,
            2
        ].reduce((acc, i)=>acc * (key.charAt(i) === '1' ? f[i] : 1 - f[i]), 1);
        const col = CORNERS[key];
        for(let i = 0; i < 3; i++)rgb[i] = rgb[i] + col[i] * wgt;
    }
    const paint = m[0] + m[1] + m[2];
    const lighten = paint === 0 ? 1 : m[3] / (m[3] + paint);
    const out = rgb.map((v)=>Math.round(v + (253 - v) * lighten * 0.85));
    return `rgb(${out[0]},${out[1]},${out[2]})`;
}
const H = 300;
function outline(c, shape, x, y, r) {
    c.beginPath();
    if (shape === 'circle') c.arc(x, y, r, 0, Math.PI * 2);
    else if (shape === 'square') c.roundRect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7, 6);
    else if (shape === 'drop') {
        c.moveTo(x, y - r);
        c.bezierCurveTo(x + r * 0.2, y - r * 0.4, x + r * 0.9, y + r * 0.1, x + r * 0.9, y + r * 0.4);
        c.arc(x, y + r * 0.4, r * 0.9, 0, Math.PI, false);
        c.bezierCurveTo(x - r * 0.9, y + r * 0.1, x - r * 0.2, y - r * 0.4, x, y - r);
    } else if (shape === 'leaf') {
        c.moveTo(x - r, y + r * 0.6);
        c.quadraticCurveTo(x - r * 0.9, y - r, x + r, y - r * 0.8);
        c.quadraticCurveTo(x + r * 0.9, y + r, x - r, y + r * 0.6);
    } else {
        for(let i = 0; i < 10; i++){
            const a = -Math.PI / 2 + i * Math.PI / 5;
            const rr = i % 2 === 0 ? r : r * 0.45;
            if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
            else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
    }
    c.closePath();
}
function mount(host, p, ctx) {
    const n = p.regions.length;
    const cap = p.caption ?? '把颜料拖到轮廓上，混出右边的颜色';
    return mountScene(host, H, cap, ctx, (api)=>{
        const session = create(p);
        const level = p.regions.map(()=>0);
        const shown = p.regions.map(()=>'rgb(253,250,243)');
        const drain = p.regions.map(()=>0);
        let held = -1;
        let hx = 0;
        let hy = 0;
        const cellOf = (w, i)=>{
            const cw = (w - 16) / n;
            return {
                x: 8 + cw * (i + 0.5),
                y: 112,
                r: Math.min(46, cw / 2 - 6)
            };
        };
        const potOf = (w, k)=>({
                x: w / 2 + (k - 1.5) * Math.min(74, (w - 24) / 4),
                y: 252,
                r: 24
            });
        return {
            draw (c, w, _h, dt, t) {
                drawCaption(c, cap, w, INK);
                const st = session.state;
                for(let i = 0; i < n; i++){
                    const q = cellOf(w, i);
                    const reg = p.regions[i];
                    const have = st.counts[i];
                    const total = have[0] + have[1] + have[2] + have[3];
                    const need = reg.mix[0] + reg.mix[1] + reg.mix[2] + reg.mix[3];
                    const goalLevel = total / need;
                    if (total === 0 && level[i] > 0.02) drain[i] = 1;
                    level[i] = level[i] + (goalLevel - level[i]) * clamp(dt * (goalLevel < level[i] ? 3 : 7), 0, 1);
                    if (total > 0) shown[i] = mixColor(have);
                    drain[i] = Math.max(0, drain[i] - dt * 2);
                    c.save();
                    outline(c, reg.shape, q.x, q.y, q.r);
                    c.fillStyle = 'rgba(253,250,243,0.9)';
                    c.fill();
                    c.clip();
                    c.fillStyle = shown[i];
                    c.fillRect(q.x - q.r - 4, q.y + q.r - level[i] * (q.r * 2 + 4), q.r * 2 + 8, q.r * 2 + 8);
                    if (level[i] > 0.02 && level[i] < 0.99) {
                        inkLine(c, q.x - q.r, q.y + q.r - level[i] * q.r * 2, q.x + q.r, q.y + q.r - level[i] * q.r * 2 + Math.sin(t * 6 + i), {
                            width: 2,
                            color: 'rgba(255,255,255,0.7)',
                            seed: i,
                            wobble: 1
                        });
                    }
                    c.restore();
                    outline(c, reg.shape, q.x, q.y, q.r);
                    const done = same(have, reg.mix);
                    c.strokeStyle = done ? PALETTE.leafDark : drain[i] > 0 ? PALETTE.red : INK;
                    c.lineWidth = done ? 3 : 2.2;
                    c.lineJoin = 'round';
                    c.stroke();
                    const sy = q.y + q.r + 22;
                    inkRect(c, q.x - 20, sy - 9, 40, 18, {
                        fill: mixColor(reg.mix),
                        width: 2,
                        seed: i + 20
                    });
                    fitText(c, reg.name, q.x, sy + 22, w / n - 8, {
                        size: 13
                    });
                    if (held >= 0) {
                        c.save();
                        c.setLineDash([
                            4,
                            4
                        ]);
                        c.lineDashOffset = -t * 12;
                        c.strokeStyle = 'rgba(58,47,42,0.4)';
                        outline(c, reg.shape, q.x, q.y, q.r + 5);
                        c.stroke();
                        c.restore();
                    }
                }
                for(let k = 0; k < 4; k++){
                    const q = potOf(w, k);
                    c.fillStyle = 'rgba(58,47,42,0.15)';
                    c.beginPath();
                    c.ellipse(q.x, q.y + q.r + 2, q.r, 5, 0, 0, Math.PI * 2);
                    c.fill();
                    inkCircle(c, q.x, q.y, q.r, {
                        fill: POT[k],
                        width: 2.4,
                        seed: k + 50
                    });
                    inkCircle(c, q.x - 6, q.y - 7, 5, {
                        fill: 'rgba(255,255,255,0.45)',
                        width: 0,
                        seed: k,
                        color: 'rgba(255,255,255,0)'
                    });
                    fitText(c, COLOR_NAMES[k], q.x, q.y + q.r + 14, 40, {
                        size: 12
                    });
                }
                if (held >= 0) {
                    c.fillStyle = 'rgba(58,47,42,0.2)';
                    c.beginPath();
                    c.ellipse(hx + 4, hy + 22, 14, 5, 0, 0, Math.PI * 2);
                    c.fill();
                    inkCircle(c, hx, hy + Math.sin(t * 12) * 1.2, 15, {
                        fill: POT[held],
                        width: 2.4,
                        seed: 70
                    });
                }
            },
            pointer: {
                down (x, y) {
                    if (session.done) return false;
                    const w = api.stage.w;
                    for(let k = 0; k < 4; k++){
                        const q = potOf(w, k);
                        if (Math.hypot(x - q.x, y - q.y) <= q.r + 6) {
                            held = k;
                            hx = x;
                            hy = y;
                            return true;
                        }
                    }
                    return false;
                },
                move (x, y) {
                    hx = x;
                    hy = y;
                },
                up (x, y) {
                    if (held < 0) return;
                    const color = held;
                    held = -1;
                    const w = api.stage.w;
                    for(let i = 0; i < n; i++){
                        const q = cellOf(w, i);
                        if (Math.hypot(x - q.x, y - q.y) <= q.r + 8) {
                            const r = session.act({
                                type: 'dab',
                                region: i,
                                color
                            });
                            if (r === 'miss') api.miss();
                            else if (r === 'ok' && session.done) api.win(q.x, q.y);
                            return;
                        }
                    }
                }
            }
        };
    });
}
export const colorPaint = {
    id: 'color-paint',
    validate,
    create,
    solve,
    mount
};
