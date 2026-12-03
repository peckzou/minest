import { GREY, INK, LEAF_DARK, RED, SAND, WHITE, WOOD, YELLOW, box, fit, ink, short, textWidth, txt } from './ink-art.js';
import { getKind } from '../activities/registry.js';
import { anim, draw, pop, show, sparkle, swap, tf, ticker, turn, walk } from './smil.js';
const f1 = (v)=>String(Math.round(v * 100) / 100);
const zh = (x, z, e)=>x.lang === 'zh' ? z : e;
const times = (count, a, b, most = 0.9)=>{
    const step = count > 1 ? Math.min(most, (b - a) / (count - 1)) : 0;
    return Array.from({
        length: count
    }, (_, i)=>a + i * step);
};
const check = (x0, y0, t, T, c = LEAF_DARK)=>pop(x0, y0, t, T, `<circle r="8" fill="${c}"/><path d="M-4 0 L-1 3 L4 -3" fill="none" stroke="${WHITE}" stroke-width="2.2"/>`);
const bits = (p, x)=>{
    const n = Math.max(1, Math.min(10, p.bits));
    const T = 7.5;
    const sp = Math.min(25, 144 / n);
    const r = Math.min(9, sp * 0.36);
    const x0 = 80 - sp * (n - 1) / 2;
    const y = 48;
    const on = Array.from({
        length: n
    }, (_, i)=>((p.start ?? 0) >> n - 1 - i & 1) === 1);
    const toggles = x.sol.filter((a)=>a.type === 'toggle').map((a)=>a.i);
    const ts = times(toggles.length, 1.1, 4.6, 0.85);
    const keys = on.map((v)=>[
            [
                0,
                v ? 1 : 0
            ]
        ]);
    const value = (o)=>o.reduce((s, b, i)=>s + (b ? 2 ** (n - 1 - i) : 0), 0);
    const sums = [
        [
            0,
            `= ${value(on)}`
        ]
    ];
    toggles.forEach((i, k)=>{
        const was = on[i];
        on[i] = !was;
        keys[i].push([
            ts[k],
            was ? 1 : 0
        ], [
            ts[k] + 0.18,
            was ? 0 : 1
        ]);
        sums.push([
            ts[k] + 0.15,
            `= ${value(on)}`
        ]);
    });
    const end = (ts[ts.length - 1] ?? 1) + 0.6;
    const final = p.rule === 'ascii' ? `= ${p.target} → ${String.fromCharCode(p.target)}` : `= ${p.target}`;
    sums.push([
        end,
        final
    ]);
    const bulbs = Array.from({
        length: n
    }, (_, i)=>{
        const cx = x0 + i * sp;
        const lit = anim('opacity', keys[i], T, 'linear');
        const place = 2 ** (n - 1 - i);
        return `<circle cx="${cx}" cy="${y}" r="${r * 1.9}" fill="${YELLOW}" opacity="0">${anim('opacity', keys[i].map(([t, v])=>[
                t,
                Number(v) * 0.45
            ]), T, 'linear')}</circle>` + `<circle cx="${cx}" cy="${y}" r="${r}" fill="${WHITE}"${ink(1.6)}/>` + `<circle cx="${cx}" cy="${y}" r="${r - 1}" fill="${YELLOW}" opacity="0">${lit}</circle>` + `<path d="M${cx - r * 0.35} ${y + 1} l${r * 0.2} ${-r * 0.4} l${r * 0.3} ${r * 0.4} l${r * 0.2} ${-r * 0.4}" fill="none"${ink(0.9)}/>` + box(cx - r * 0.55, y + r - 0.5, r * 1.1, r * 0.7, GREY, 1.2, 1.2) + (p.locked?.includes(i) ? `<text x="${cx}" y="${y - r - 3}" font-size="7" text-anchor="middle">🔒</text>` : '') + txt(cx, y + r + 13, String(place), fit(String(place), sp - 2, 9));
    }).join('');
    const label = p.rule === 'ascii' ? `ASCII ${String.fromCharCode(p.target)}` : `${zh(x, '目标', 'Goal')} ${p.target}`;
    const body = box(52, 8, 56, 16, x.tint, 8, 1.4) + txt(80, 19.5, label, fit(label, 50, 9)) + bulbs + ticker(80, 104, sums, T, {
        'font-size': 15,
        'text-anchor': 'middle',
        fill: INK,
        'font-weight': 800
    }) + sparkle(80 + final.length * 4.2, 99, end, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const hm = (m)=>{
    const mm = (m % 720 + 720) % 720;
    const h = Math.floor(mm / 60);
    return `${h === 0 ? 12 : h}:${String(mm % 60).padStart(2, '0')}`;
};
const clockSet = (p, x)=>{
    const T = 7;
    const S = p.start[0] * 60 + p.start[1];
    const set = x.sol.find((a)=>a.type === 'set');
    const E = typeof set?.t === 'number' ? set.t : p.target[0] * 60 + p.target[1];
    const diff = ((E - S) % 720 + 720) % 720;
    const cx = 56, cy = 62, R = 42;
    const ticks = Array.from({
        length: 60
    }, (_, i)=>{
        const a = i * 6 * Math.PI / 180, big = i % 5 === 0;
        const r1 = R - (big ? 7 : 3.5);
        return `<line x1="${cx + Math.sin(a) * r1}" y1="${cy - Math.cos(a) * r1}" x2="${cx + Math.sin(a) * (R - 1.5)}" y2="${cy - Math.cos(a) * (R - 1.5)}"${ink(big ? 1.6 : 0.7)}/>`;
    }).join('');
    const nums = [
        12,
        3,
        6,
        9
    ].map((h)=>{
        const a = h * 30 * Math.PI / 180;
        return txt(cx + Math.sin(a) * (R - 14), cy - Math.cos(a) * (R - 14) + 3.5, String(h), 10);
    }).join('');
    const t0 = 1.1, t1 = 4.4;
    const sweep = Math.min(diff, 60);
    const arc = (deg)=>{
        const a0 = S % 60 * 6 * Math.PI / 180, a1 = (S % 60 * 6 + deg) * Math.PI / 180, rr = R - 9;
        return `M${cx} ${cy} L${cx + Math.sin(a0) * rr} ${cy - Math.cos(a0) * rr} A${rr} ${rr} 0 ${deg > 180 ? 1 : 0} 1 ${cx + Math.sin(a1) * rr} ${cy - Math.cos(a1) * rr} Z`;
    };
    const steps = 8;
    const arcKeys = Array.from({
        length: steps + 1
    }, (_, i)=>[
            t0 + (t1 - t0) * i / steps,
            arc(Math.max(0.5, sweep * 6 * i / steps))
        ]);
    const body = `<circle cx="${cx}" cy="${cy + 2}" r="${R}" fill="${INK}" opacity=".12"/>` + `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${WHITE}"${ink(2.4)}/>` + `<path d="${arc(0.5)}" fill="${x.c}" opacity=".22">${anim('d', [
        [
            0,
            arc(0.5)
        ],
        ...arcKeys
    ], T, 'linear')}</path>` + ticks + nums + turn([
        [
            0,
            S % 720 * 0.5
        ],
        [
            t0,
            S % 720 * 0.5
        ],
        [
            t1,
            ((S + diff) % 720 === S + diff ? S + diff : S + diff) * 0.5
        ]
    ], cx, cy, T, `<line x1="${cx}" y1="${cy + 4}" x2="${cx}" y2="${cy - 22}"${ink(4.2)}/>`) + turn([
        [
            0,
            S % 60 * 6
        ],
        [
            t0,
            S % 60 * 6
        ],
        [
            t1,
            S % 60 * 6 + diff * 6
        ]
    ], cx, cy, T, `<line x1="${cx}" y1="${cy + 6}" x2="${cx}" y2="${cy - 33}" stroke="${x.c}" stroke-width="2.6"/>`, 'ease') + `<circle cx="${cx}" cy="${cy}" r="3.2" fill="${INK}"/>` + box(106, 24, 48, 26, INK, 6, 0) + ticker(130, 42, [
        [
            0,
            hm(S)
        ],
        [
            t1 + 0.05,
            hm(E)
        ]
    ], T, {
        'font-size': 15,
        'text-anchor': 'middle',
        fill: YELLOW,
        'font-weight': 800,
        'font-family': 'ui-monospace, Menlo, monospace'
    }) + `<g>${show(t0 - 0.2, T)}${box(108, 60, 44, 18, x.tint, 9, 1.3)}${txt(130, 72.5, `+${Math.floor(diff / 60)}:${String(diff % 60).padStart(2, '0')}`, 10)}</g>` + `<g>${show(t1, T)}${txt(130, 96, zh(x, '到了！', 'There!'), 11, {
        fill: LEAF_DARK
    })}</g>` + sparkle(130, 37, t1 + 0.05, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const fractionCut = (p, x)=>{
    const T = 7.5;
    const n = Math.max(2, Math.min(16, p.parts));
    const sh = Math.max(0, Math.min(n, p.shade));
    const cutT = times(n, 0.9, 2.9, 0.3);
    const shadeT = times(Math.max(1, sh), cutT[cutT.length - 1] + 0.5, 5.0, 0.45);
    let pic = '';
    if (p.shape === 'pizza') {
        const cx = 56, cy = 60, R = 42;
        const pt = (a, r)=>`${cx + Math.sin(a) * r} ${cy - Math.cos(a) * r}`;
        const wedges = Array.from({
            length: sh
        }, (_, i)=>{
            const a0 = i * 2 * Math.PI / n, a1 = (i + 1) * 2 * Math.PI / n;
            return `<path d="M${cx} ${cy} L${pt(a0, R - 4)} A${R - 4} ${R - 4} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${pt(a1, R - 4)} Z" fill="${x.c}" opacity="0">${anim('opacity', [
                [
                    0,
                    0
                ],
                [
                    shadeT[i],
                    0
                ],
                [
                    shadeT[i] + 0.25,
                    0.78
                ]
            ], T, 'linear')}</path>`;
        }).join('');
        const pep = Array.from({
            length: 9
        }, ()=>{
            const a = x.rnd() * Math.PI * 2, r = 9 + x.rnd() * 22;
            return `<circle cx="${cx + Math.cos(a) * r}" cy="${cy + Math.sin(a) * r}" r="3.6" fill="${RED}" opacity=".85"/>`;
        }).join('');
        const cuts = Array.from({
            length: n
        }, (_, i)=>{
            const a = i * 2 * Math.PI / n;
            return `<line x1="${cx}" y1="${cy}" x2="${cx + Math.sin(a) * R}" y2="${cy - Math.cos(a) * R}"${ink(1.8)}${draw(R, cutT[i], cutT[i] + 0.28, T)}</line>`;
        }).join('');
        pic = `<circle cx="${cx}" cy="${cy + 2}" r="${R}" fill="${INK}" opacity=".12"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="#f7c873" stroke="${WOOD}" stroke-width="5"/>` + pep + wedges + cuts + `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none"${ink(1.6)}/>`;
    } else {
        const X = 10, Y = 46, W = 96, H = 30;
        const w = W / n;
        const shaded = Array.from({
            length: sh
        }, (_, i)=>`<rect x="${X + i * w}" y="${Y}" width="${w}" height="${H}" fill="${x.c}" opacity="0">${anim('opacity', [
                [
                    0,
                    0
                ],
                [
                    shadeT[i],
                    0
                ],
                [
                    shadeT[i] + 0.25,
                    0.78
                ]
            ], T, 'linear')}</rect>`).join('');
        const cuts = Array.from({
            length: n - 1
        }, (_, i)=>`<line x1="${X + (i + 1) * w}" y1="${Y}" x2="${X + (i + 1) * w}" y2="${Y + H}"${ink(1.6)}${draw(H, cutT[i], cutT[i] + 0.25, T)}</line>`).join('');
        pic = `<rect x="${X}" y="${Y + 2}" width="${W}" height="${H}" rx="3" fill="${INK}" opacity=".12"/>` + box(X, Y, W, H, SAND, 3, 2) + shaded + cuts + box(X, Y, W, H, 'none', 3, 2);
    }
    const fx = 132;
    const top = sh > 0 ? ticker(fx, 52, [
        [
            0,
            ''
        ],
        ...shadeT.slice(0, sh).map((t, i)=>[
                t + 0.1,
                String(i + 1)
            ])
    ], T, {
        'font-size': 20,
        'text-anchor': 'middle',
        fill: x.c,
        'font-weight': 800
    }) : txt(fx, 52, '1', 20, {
        fill: x.c
    });
    const frac = `<g>${show(cutT[0], T)}${top}<line x1="${fx - 13}" y1="${58}" x2="${fx + 13}" y2="${58}"${ink(2.4)}/>` + ticker(fx, 80, cutT.map((t, i)=>[
            t + 0.1,
            String(i + 1)
        ]), T, {
        'font-size': 20,
        'text-anchor': 'middle',
        fill: INK,
        'font-weight': 800
    }) + '</g>';
    const done = (sh ? shadeT[sh - 1] : cutT[n - 1]) + 0.5;
    return {
        body: pic + frac + sparkle(fx, 66, done, T),
        T,
        poster: T - 0.9
    };
};
const balanceScale = (p, x)=>{
    const T = 8;
    const L = 50, px = 80, py = 38;
    const left = p.left.map((v)=>({
            v,
            label: String(v)
        }));
    if (p.hidden !== undefined) left.push({
        v: p.hidden,
        label: '?'
    });
    const right = p.right.map((v)=>({
            v,
            label: String(v)
        }));
    const puts = x.sol.filter((a)=>a.type === 'put');
    const ts = times(puts.length, 1.6, 5.2, 1.3);
    puts.forEach((a, k)=>(a.side === 'L' ? left : right).push({
            v: p.weights[a.w],
            label: String(p.weights[a.w]),
            t: ts[k]
        }));
    const sum = (s, t)=>s.filter((w)=>w.t === undefined || w.t <= t).reduce((n, w)=>n + w.v, 0);
    const ang = (t)=>Math.max(-15, Math.min(15, (sum(right, t) - sum(left, t)) * 2.4));
    const moments = [
        0,
        ...ts.map((t)=>t + 0.02)
    ];
    const angKeys = [];
    moments.forEach((m, i)=>{
        const a = ang(m);
        if (i === 0) angKeys.push([
            0,
            a
        ]);
        else angKeys.push([
            m,
            ang(moments[i - 1])
        ], [
            m + 0.55,
            a
        ]);
    });
    const end = (k, side)=>{
        const r = k * Math.PI / 180;
        return [
            px + side * L * Math.cos(r),
            py + side * L * Math.sin(r)
        ];
    };
    const panKeys = (side)=>angKeys.map(([t, a])=>[
                t,
                ...end(Number(a), side)
            ]);
    const items = (s)=>s.map((w, j)=>{
            const row = Math.floor(j / 3), col = j % 3;
            const ix = -11 + col * 11, iy = 11 - row * 11;
            const hidden = w.label === '?';
            const shape = hidden ? `<path d="M${ix - 5} ${iy + 9} Q${ix - 6} ${iy + 1} ${ix - 2} ${iy} L${ix + 2} ${iy} Q${ix + 6} ${iy + 1} ${ix + 5} ${iy + 9} Z" fill="${x.c}"${ink(1.2)}/>` + txt(ix, iy + 7.6, '?', 7.5, {
                fill: WHITE
            }) : box(ix - 5, iy, 10, 9.5, w.t !== undefined ? YELLOW : x.tint, 2, 1.2) + txt(ix, iy + 7.2, w.label, fit(w.label, 9, 7));
            if (w.t === undefined) return shape;
            return `<g>${tf('translate', [
                [
                    0,
                    '0 -40'
                ],
                [
                    w.t - 0.45,
                    '0 -40'
                ],
                [
                    w.t,
                    '0 0'
                ]
            ], T, 'ease')}${show(w.t - 0.45, T)}${shape}</g>`;
        }).join('');
    const pan = (side, s)=>walk(panKeys(side), T, `<line x1="0" y1="0" x2="-14" y2="21"${ink(1)}/><line x1="0" y1="0" x2="14" y2="21"${ink(1)}/>${items(s)}<path d="M-18 21 Q0 31 18 21 Z" fill="${WOOD}"${ink(1.6)}/>`);
    const eq = `${left.filter((w)=>w.t === undefined).map((w)=>w.label === '?' ? 'x' : w.label).join(' + ') || '0'}`;
    const doneT = (ts[ts.length - 1] ?? 1.6) + 0.7;
    const lhs = left.map((w)=>w.label === '?' ? 'x' : w.label).join('+');
    const rhs = right.map((w)=>w.label).join('+');
    const final = p.hidden !== undefined ? `x = ${p.hidden}` : `${sum(left, 99)} = ${sum(right, 99)}`;
    const body = `<path d="M${px - 18} 108 L${px} ${py + 4} L${px + 18} 108 Z" fill="${WOOD}"${ink(1.8)}/>` + box(px - 26, 106, 52, 6, INK, 2, 0) + pan(-1, left) + pan(1, right) + turn(angKeys, px, py, T, `<line x1="${px - L}" y1="${py}" x2="${px + L}" y2="${py}"${ink(4)}/><circle cx="${px - L}" cy="${py}" r="2.6" fill="${INK}"/><circle cx="${px + L}" cy="${py}" r="2.6" fill="${INK}"/>`) + `<circle cx="${px}" cy="${py}" r="4.5" fill="${YELLOW}"${ink(1.6)}/>` + ticker(80, 14, [
        [
            0,
            `${eq} ? ${right.filter((w)=>w.t === undefined).map((w)=>w.label).join(' + ') || '0'}`
        ],
        [
            doneT,
            `${lhs} = ${rhs}`
        ]
    ], T, {
        'font-size': fit(`${lhs} = ${rhs}`, 140, 11),
        'text-anchor': 'middle',
        fill: INK,
        'font-weight': 800
    }) + `<g>${show(doneT + 0.2, T)}${box(118, 88, 38, 16, x.tint, 8, 1.2)}${txt(137, 99.5, final, fit(final, 34, 9))}</g>` + sparkle(px, py, doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const countTap = (p, x)=>{
    const T = 7.5;
    const n = Math.min(12, p.items.length);
    const cols = Math.min(6, Math.ceil(n / 2));
    const rows = Math.ceil(n / cols);
    const cw = 128 / cols, rh = Math.min(36, 78 / rows);
    const good = p.good.filter((g)=>g < n);
    const ts = times(good.length, 1.3, 5.0, 0.8);
    const pos = Array.from({
        length: n
    }, (_, i)=>{
        const r = Math.floor(i / cols), c = i % cols;
        const jig = /^\d+$/.test(p.items[i] ?? '') ? 0.1 : 0.3;
        return [
            8 + cw * (c + 0.5) + (x.rnd() - 0.5) * cw * jig,
            40 + rh * (r + 0.5) + (x.rnd() - 0.5) * rh * 0.25
        ];
    });
    const items = pos.map(([ix, iy], i)=>{
        const d = 2 + x.rnd() * 2, ph = x.rnd() * 2;
        const k = [
            [
                0,
                ix,
                iy
            ],
            [
                ph,
                ix,
                iy - d
            ],
            [
                ph + 1.5,
                ix,
                iy + d
            ],
            [
                ph + 3,
                ix,
                iy - d
            ],
            [
                ph + 4.5,
                ix,
                iy + d
            ],
            [
                T,
                ix,
                iy
            ]
        ];
        const label = p.items[i];
        const big = [
            ...label
        ].length <= 2;
        const fs = Math.min(20, rh * 0.62, cw * 0.74 / Math.max(1, textWidth(label)));
        return walk(k.filter((q)=>q[0] <= T).sort((a, b)=>a[0] - b[0]), T, big ? `<text y="${(fs * 0.32).toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle"${/^\d+$/.test(label) ? ` font-weight="800" fill="${INK}"` : ''}>${label}</text>` : txt(0, 3, short(label, 5), 8), 'ease');
    }).join('');
    const rings = good.map((g, k)=>{
        const [ix, iy] = pos[g];
        const rr = Math.min(15, rh * 0.48, cw * 0.48);
        return `<circle cx="${ix}" cy="${iy}" r="${rr}" fill="none" stroke="${x.c}" stroke-width="2.6" transform="rotate(-90 ${ix} ${iy})"${draw(rr * 6.3, ts[k], ts[k] + 0.35, T)}</circle>` + pop(ix + rr * 0.8, iy - rr * 0.8, ts[k] + 0.3, T, `<circle r="6" fill="${x.c}"/>${txt(0, 3, String(k + 1), 8, {
            fill: WHITE
        })}`);
    }).join('');
    const doneT = (ts[ts.length - 1] ?? 1) + 0.6;
    const body = box(6, 6, 148, 20, WHITE, 10, 1.4) + txt(80, 20, short(p.ask, 22), fit(short(p.ask, 22), 136, 10)) + items + rings + `<g>${show(doneT, T)}${pop(147, 108, doneT, T, `<circle r="10" fill="${LEAF_DARK}"/>${txt(0, 4, String(good.length), 11, {
        fill: WHITE
    })}`)}</g>`;
    return {
        body,
        T,
        poster: T - 0.9
    };
};
function plane(R, id, box0 = {
    x: 32,
    y: 12,
    w: 96,
    h: 96
}) {
    const X = (v)=>box0.x + (v + R) / (2 * R) * box0.w;
    const Y = (v)=>box0.y + box0.h - (v + R) / (2 * R) * box0.h;
    let grid = `<rect x="${box0.x}" y="${box0.y}" width="${box0.w}" height="${box0.h}" fill="${WHITE}" rx="3"${ink(1.2)}/>`;
    for(let v = -R + 1; v < R; v++){
        grid += `<line x1="${X(v)}" y1="${box0.y}" x2="${X(v)}" y2="${box0.y + box0.h}" stroke="${INK}" stroke-width=".4" opacity=".25"/>`;
        grid += `<line x1="${box0.x}" y1="${Y(v)}" x2="${box0.x + box0.w}" y2="${Y(v)}" stroke="${INK}" stroke-width=".4" opacity=".25"/>`;
    }
    grid += `<line x1="${X(0)}" y1="${box0.y}" x2="${X(0)}" y2="${box0.y + box0.h}"${ink(1.1)}/><line x1="${box0.x}" y1="${Y(0)}" x2="${box0.x + box0.w}" y2="${Y(0)}"${ink(1.1)}/>`;
    const clip = `<clipPath id="${id}"><rect x="${box0.x}" y="${box0.y}" width="${box0.w}" height="${box0.h}" rx="3"/></clipPath>`;
    return {
        X,
        Y,
        grid,
        clip,
        R
    };
}
const lineThrough = (a, b)=>{
    if (Math.abs(a[0] - b[0]) < 1e-9) return null;
    const m = (b[1] - a[1]) / (b[0] - a[0]);
    return {
        m,
        b: a[1] - m * a[0]
    };
};
const fmtLine = (m, b)=>{
    const mm = Math.abs(m - 1) < 1e-9 ? '' : Math.abs(m + 1) < 1e-9 ? '−' : f1(m).replace('-', '−');
    const head = Math.abs(m) < 1e-9 ? '' : `${mm}x`;
    const tail = Math.abs(b) < 1e-9 ? '' : `${head ? b > 0 ? ' + ' : ' − ' : b < 0 ? '−' : ''}${f1(Math.abs(b))}`;
    return `y = ${head}${tail}` || 'y = 0';
};
const STAR = 'M0 -5.5 L1.6 -1.7 L5.5 -1.7 L2.4 0.8 L3.4 4.8 L0 2.4 L-3.4 4.8 L-2.4 0.8 L-5.5 -1.7 L-1.6 -1.7 Z';
const graphPlot = (p, x)=>{
    const T = 7.5;
    const R = p.range;
    const id = `pc${x.skill.id.replace(/[^a-z0-9]/gi, '')}`;
    const P = plane(R, id, {
        x: 36,
        y: 24,
        w: 88,
        h: 92
    });
    const h = [
        [
            ...p.start[0]
        ],
        [
            ...p.start[1]
        ]
    ];
    const moves = x.sol.filter((a)=>a.type === 'move');
    const ts = times(moves.length, 1.0, 3.6, 1.3);
    const frames = [
        {
            t: 0,
            h: h.map((q)=>[
                    ...q
                ])
        },
        {
            t: 0.9,
            h: h.map((q)=>[
                    ...q
                ])
        }
    ];
    moves.forEach((a, k)=>{
        h[a.i] = [
            a.x,
            a.y
        ];
        frames.push({
            t: ts[k] + 1.0,
            h: h.map((q)=>[
                    ...q
                ])
        });
    });
    const doneT = frames[frames.length - 1].t + 0.3;
    let curve = '';
    let label = '';
    if (p.mode === 'parabola') {
        const pathOf = (hh)=>{
            const [[vh, vk], [qx, qy]] = hh;
            const a = Math.abs(qx - vh) < 1e-9 ? 0 : (qy - vk) / (qx - vh) ** 2;
            const pts = [];
            for(let i = 0; i <= 24; i++){
                const xv = -R + 2 * R * i / 24;
                const yv = Math.max(-3 * R, Math.min(3 * R, a * (xv - vh) ** 2 + vk));
                pts.push(`${i ? 'L' : 'M'}${P.X(xv).toFixed(2)} ${P.Y(yv).toFixed(2)}`);
            }
            return pts.join(' ');
        };
        const keys = frames.map((fr)=>[
                fr.t,
                pathOf(fr.h)
            ]);
        curve = `<path d="${keys[0][1]}" fill="none" stroke="${x.c}" stroke-width="2.8">${anim('d', keys, T, 'ease')}</path>`;
        const [[vh, vk], [qx, qy]] = h;
        const a = Math.abs(qx - vh) < 1e-9 ? 1 : (qy - vk) / (qx - vh) ** 2;
        const sa = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '−' : f1(a);
        label = `y = ${sa}(x ${vh >= 0 ? '−' : '+'} ${f1(Math.abs(vh))})² ${vk >= 0 ? '+' : '−'} ${f1(Math.abs(vk))}`;
    } else {
        const seg = (hh)=>{
            const l = lineThrough(hh[0], hh[1]);
            if (!l) return [
                P.X(hh[0][0]),
                P.Y(-R * 3),
                P.X(hh[0][0]),
                P.Y(R * 3)
            ];
            return [
                P.X(-R * 3),
                P.Y(l.m * -R * 3 + l.b),
                P.X(R * 3),
                P.Y(l.m * R * 3 + l.b)
            ];
        };
        const segs = frames.map((fr)=>[
                fr.t,
                seg(fr.h)
            ]);
        const attr = (i)=>segs.map(([t, s])=>[
                    t,
                    s[i]
                ]);
        const s0 = segs[0][1];
        curve = `<line x1="${s0[0]}" y1="${s0[1]}" x2="${s0[2]}" y2="${s0[3]}" stroke="${x.c}" stroke-width="2.8">${anim('x1', attr(0), T)}${anim('y1', attr(1), T)}${anim('x2', attr(2), T)}${anim('y2', attr(3), T)}</line>`;
        const l = lineThrough(h[0], h[1]);
        label = l ? fmtLine(l.m, l.b) : `x = ${f1(h[0][0])}`;
    }
    const handles = [
        0,
        1
    ].map((i)=>{
        const kf = frames.map((fr)=>[
                fr.t,
                P.X(fr.h[i][0]),
                P.Y(fr.h[i][1])
            ]);
        return walk(kf, T, `<circle r="4.2" fill="${WHITE}" stroke="${x.c}" stroke-width="2.2"/>`);
    }).join('');
    const stars = (p.points ?? []).map(([sx, sy], i)=>`<g transform="translate(${P.X(sx)} ${P.Y(sy)})"><path d="${STAR}" fill="${GREY}"${ink(0.8)}>${swap('fill', [
            [
                0,
                GREY
            ],
            [
                doneT - 0.2 + i * 0.12,
                YELLOW
            ]
        ], T)}</path></g>`).join('');
    const body = `<defs>${P.clip}</defs>` + P.grid + `<g clip-path="url(#${id})">${curve}</g>` + stars + handles + `<g>${show(doneT, T)}${box(80 - Math.min(150, 16 + label.length * 5.4) / 2, 3, Math.min(150, 16 + label.length * 5.4), 17, YELLOW, 8.5, 1.3)}${txt(80, 15.5, label, fit(label, 140, 10), {
        'font-family': 'ui-serif, Georgia, serif',
        'font-style': 'italic'
    })}</g>` + sparkle(P.X(h[1][0]), P.Y(h[1][1]), doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
function minAngle(v) {
    let m = 180;
    for(let i = 0; i < 3; i++){
        const a = v[i], b = v[(i + 1) % 3], c = v[(i + 2) % 3];
        const ab = [
            b[0] - a[0],
            b[1] - a[1]
        ], ac = [
            c[0] - a[0],
            c[1] - a[1]
        ];
        const l = Math.hypot(ab[0], ab[1]) * Math.hypot(ac[0], ac[1]);
        if (!l) return 0;
        m = Math.min(m, Math.acos(Math.max(-1, Math.min(1, (ab[0] * ac[0] + ab[1] * ac[1]) / l))) * 180 / Math.PI);
    }
    return m;
}
function fuller(p, moves) {
    const kind = getKind('geometry-drag');
    if (!kind || !moves.length || moves.length > 2) return moves;
    const apply = (ms)=>{
        const v = p.start.map((q)=>[
                ...q
            ]);
        for (const m of ms)v[m.i] = [
            m.x,
            m.y
        ];
        return v;
    };
    const wins = (ms)=>{
        const ses = kind.create(p);
        for (const m of ms)ses.act({
            type: 'move',
            ...m
        });
        return ses.done;
    };
    let best = moves, score = minAngle(apply(moves));
    if (score >= 30) return moves;
    const idx = moves.map((m)=>m.i);
    const pts = [];
    for(let gx = 0; gx <= p.cols; gx++)for(let gy = 0; gy <= p.rows; gy++)pts.push([
        gx,
        gy
    ]);
    const tryOne = (ms)=>{
        const v = apply(ms);
        const sc = minAngle(v) - 0.01 * ms.reduce((d, m)=>d + Math.abs(m.x - p.start[m.i][0]) + Math.abs(m.y - p.start[m.i][1]), 0);
        if (sc > score + 1 && wins(ms)) score = sc, best = ms.map((m)=>({
                type: 'move',
                ...m
            }));
    };
    const two = (i, j)=>{
        for (const [a, b] of pts)for (const [c, d] of pts)tryOne([
            {
                i,
                x: a,
                y: b
            },
            {
                i: j,
                x: c,
                y: d
            }
        ].sort((m, n)=>m.i - n.i));
    };
    if (idx.length === 1) {
        for (const [a, b] of pts)tryOne([
            {
                i: idx[0],
                x: a,
                y: b
            }
        ]);
        if (score < 25) {
            for (const j of [
                0,
                1,
                2
            ])if (j !== idx[0] && !p.fixed?.includes(j)) two(idx[0], j);
        }
    } else two(idx[0], idx[1]);
    return best;
}
const geometryDrag = (p, x)=>{
    const T = 8;
    const moves = fuller(p, x.sol.filter((a)=>a.type === 'move'));
    const all = [
        ...p.start,
        ...moves.map((a)=>[
                a.x,
                a.y
            ])
    ];
    const x0 = Math.max(0, Math.min(...all.map((q)=>q[0])) - 1), x1 = Math.min(p.cols, Math.max(...all.map((q)=>q[0])) + 1);
    const y0 = Math.max(0, Math.min(...all.map((q)=>q[1])) - 1), y1 = Math.min(p.rows, Math.max(...all.map((q)=>q[1])) + 1);
    const u = Math.min(140 / Math.max(1, x1 - x0), 92 / Math.max(1, y1 - y0), 24);
    const ox = 80 - u * (x0 + x1) / 2, oy = 62 - u * (y0 + y1) / 2;
    const X = (v)=>ox + v * u, Y = (v)=>oy + v * u;
    const tri = p.start.map((q)=>[
            ...q
        ]);
    const ts = times(moves.length, 1.0, 3.6, 1.2);
    const frames = [
        {
            t: 0,
            v: tri.map((q)=>[
                    ...q
                ])
        },
        {
            t: 0.9,
            v: tri.map((q)=>[
                    ...q
                ])
        }
    ];
    moves.forEach((a, k)=>{
        tri[a.i] = [
            a.x,
            a.y
        ];
        frames.push({
            t: ts[k] + 1.0,
            v: tri.map((q)=>[
                    ...q
                ])
        });
    });
    const doneT = frames[frames.length - 1].t + 0.25;
    const pts = (v)=>v.map(([a, b])=>`${X(a).toFixed(2)},${Y(b).toFixed(2)}`).join(' ');
    let grid = '';
    for(let i = 0; i <= p.cols; i++)for(let j = 0; j <= p.rows; j++)if (X(i) > 2 && X(i) < 158 && Y(j) > 2 && Y(j) < 118) grid += `<circle cx="${X(i)}" cy="${Y(j)}" r="1.3" fill="${INK}" opacity=".35"/>`;
    const poly = `<polygon points="${pts(frames[0].v)}" fill="${x.c}" fill-opacity=".28" stroke="${INK}" stroke-width="2">${anim('points', frames.map((fr)=>[
            fr.t,
            pts(fr.v)
        ]), T)}</polygon>`;
    const corners = [
        0,
        1,
        2
    ].map((i)=>{
        const kf = frames.map((fr)=>[
                fr.t,
                X(fr.v[i][0]),
                Y(fr.v[i][1])
            ]);
        const pinned = p.fixed?.includes(i);
        return walk(kf, T, pinned ? `<rect x="-3.6" y="-3.6" width="7.2" height="7.2" fill="${INK}"/>` : `<circle r="4.4" fill="${WHITE}" stroke="${x.c}" stroke-width="2.2"/>`);
    }).join('');
    const v = tri;
    const d2 = (a, b)=>(a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
    const sides = [
        d2(v[1], v[2]),
        d2(v[0], v[2]),
        d2(v[0], v[1])
    ];
    const notes = [];
    const cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cy = (v[0][1] + v[1][1] + v[2][1]) / 3;
    const angleAt = (i)=>{
        const a = v[i], b = v[(i + 1) % 3], c = v[(i + 2) % 3];
        const ab = [
            b[0] - a[0],
            b[1] - a[1]
        ], ac = [
            c[0] - a[0],
            c[1] - a[1]
        ];
        return Math.acos((ab[0] * ac[0] + ab[1] * ac[1]) / Math.sqrt((ab[0] ** 2 + ab[1] ** 2) * (ac[0] ** 2 + ac[1] ** 2))) * 180 / Math.PI;
    };
    for (const g of p.goals){
        if (g.type === 'right' || g.type === 'sides' && true) {
            const i = [
                0,
                1,
                2
            ].find((k)=>Math.abs(angleAt(k) - 90) < 0.5);
            if (i !== undefined) {
                const a = v[i], b = v[(i + 1) % 3], c = v[(i + 2) % 3];
                const s = 0.55;
                const nb = [
                    (b[0] - a[0]) / Math.sqrt(d2(a, b)),
                    (b[1] - a[1]) / Math.sqrt(d2(a, b))
                ], nc = [
                    (c[0] - a[0]) / Math.sqrt(d2(a, c)),
                    (c[1] - a[1]) / Math.sqrt(d2(a, c))
                ];
                const p1 = [
                    a[0] + nb[0] * s,
                    a[1] + nb[1] * s
                ], p2 = [
                    a[0] + (nb[0] + nc[0]) * s,
                    a[1] + (nb[1] + nc[1]) * s
                ], p3 = [
                    a[0] + nc[0] * s,
                    a[1] + nc[1] * s
                ];
                notes.push(`<path d="M${X(p1[0])} ${Y(p1[1])} L${X(p2[0])} ${Y(p2[1])} L${X(p3[0])} ${Y(p3[1])}" fill="none" stroke="${RED}" stroke-width="1.8"/>`);
            }
        }
        if (g.type === 'sides') {
            [
                0,
                1,
                2
            ].forEach((i)=>{
                const a = v[(i + 1) % 3], b = v[(i + 2) % 3];
                const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
                const dx = mx - cx, dy = my - cy, dl = Math.hypot(dx, dy) || 1;
                const len = Math.sqrt(sides[i]);
                const s = Number.isInteger(Math.round(len * 1000) / 1000) ? String(Math.round(len)) : `√${sides[i]}`;
                notes.push(`<g transform="translate(${X(mx + dx / dl * 0.75)} ${Y(my + dy / dl * 0.75)})"><circle r="7" fill="${YELLOW}"${ink(1)}/>${txt(0, 3, s, 8)}</g>`);
            });
        }
        if (g.type === 'area') {
            const per = Math.sqrt(sides[0]) + Math.sqrt(sides[1]) + Math.sqrt(sides[2]);
            const area2 = Math.abs((v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[2][0] - v[0][0]) * (v[1][1] - v[0][1]));
            const inr = area2 / per * u;
            const ys = v.map((q)=>Y(q[1])), xs = v.map((q)=>X(q[0]));
            const sl = sides.map(Math.sqrt);
            const ix = (sl[0] * v[0][0] + sl[1] * v[1][0] + sl[2] * v[2][0]) / per, iy = (sl[0] * v[0][1] + sl[1] * v[1][1] + sl[2] * v[2][1]) / per;
            const room = inr >= 21;
            const ax = room ? X(ix) : Math.max(22, Math.min(138, (Math.min(...xs) + Math.max(...xs)) / 2));
            const ay = room ? Y(iy) : Math.max(...ys) + 15 <= 112 ? Math.max(...ys) + 15 : Math.min(...ys) - 12;
            notes.push(`<g transform="translate(${ax} ${ay})">${box(-19, -7.5, 38, 14, WHITE, 7, 1)}${txt(0, 3, `${zh(x, '面积', 'Area')} ${g.n}`, 8)}</g>`);
        }
        if (g.type === 'angle') {
            const a = v[g.vertex];
            notes.push(`<g transform="translate(${X(a[0])} ${Y(a[1]) - 9})">${box(-12, -7, 24, 12, YELLOW, 6, 1)}${txt(0, 2.5, `${g.deg}°`, 8)}</g>`);
        }
        if (g.type === 'isosceles') {
            const eq = [
                0,
                1,
                2
            ].filter((i)=>sides.filter((s)=>s === sides[i]).length >= 2);
            eq.forEach((i)=>{
                const a = v[(i + 1) % 3], b = v[(i + 2) % 3];
                const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
                const nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1;
                notes.push(`<line x1="${X(mx - nx / nl * 0.3)}" y1="${Y(my - ny / nl * 0.3)}" x2="${X(mx + nx / nl * 0.3)}" y2="${Y(my + ny / nl * 0.3)}" stroke="${RED}" stroke-width="2"/>`);
            });
        }
    }
    const body = grid + poly + corners + `<g>${show(doneT, T)}${notes.join('')}</g>` + sparkle(X(cx), Y(cy), doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const probability = (p, x)=>{
    const T = 8;
    const rows = Math.max(2, Math.min(9, p.rows));
    const bins = rows + 1;
    const bw = Math.min(14, 120 / bins);
    const top = 18, rh = Math.min(6.5, 50 / rows);
    const bx = (j)=>80 + (j - rows / 2) * bw;
    const tilt = x.sol.find((a)=>a.type === 'tilt')?.v ?? p.start;
    const pr = Math.max(0.05, Math.min(0.95, tilt / 10));
    let pegs = '';
    for(let r = 0; r < rows; r++)for(let i = 0; i <= r; i++)pegs += `<circle cx="${80 + (i - r / 2) * bw}" cy="${top + r * rh}" r="1.5" fill="${INK}"/>`;
    const balls = 16;
    const counts = Array(bins).fill(0);
    const binTop = top + rows * rh + 4, binBottom = 110;
    const landed = [];
    const paths = Array.from({
        length: balls
    }, (_, b)=>{
        let pos = 0;
        const t0 = 0.7 + b * 0.32;
        const kf = [
            [
                0,
                80,
                top - 8
            ],
            [
                t0,
                80,
                top - 8
            ]
        ];
        for(let r = 0; r < rows; r++){
            if (x.rnd() < pr) pos++;
            kf.push([
                t0 + (r + 1) * 0.1,
                80 + (pos - (r + 1) / 2) * bw,
                top + r * rh + rh * 0.6
            ]);
        }
        const j = pos;
        const stack = counts[j]++;
        const t1 = t0 + rows * 0.1 + 0.25;
        kf.push([
            t1,
            bx(j),
            binBottom - 3.4 - stack * Math.min(6.4, bw * 0.62)
        ]);
        landed.push({
            j,
            t: t1
        });
        return walk(kf, T, `<circle r="${Math.min(3.2, bw * 0.3)}" fill="${j === p.target ? x.c : GREY}"${ink(0.8)}/>`, 'linear').replace('<g ', `<g opacity="1" `).replace('>', `>${anim('opacity', [
            [
                0,
                0
            ],
            [
                t0,
                0
            ],
            [
                t0 + 0.05,
                1
            ]
        ], T, 'linear')}`);
    }).join('');
    let binsSvg = '';
    for(let j = 0; j <= bins; j++)binsSvg += `<line x1="${80 + (j - bins / 2) * bw}" y1="${binTop}" x2="${80 + (j - bins / 2) * bw}" y2="${binBottom}"${ink(1)}/>`;
    binsSvg += `<line x1="${80 - bins / 2 * bw}" y1="${binBottom}" x2="${80 + bins / 2 * bw}" y2="${binBottom}"${ink(1.6)}/>`;
    const tx = bx(p.target);
    const target = `<rect x="${tx - bw / 2}" y="${binTop}" width="${bw}" height="${binBottom - binTop}" fill="${x.c}" opacity=".18"/><g transform="translate(${tx} ${binTop - 6})"><path d="${STAR}" fill="${YELLOW}"${ink(0.8)}/></g>`;
    const lean = (tilt - 5) * 3;
    const dial = `<g transform="translate(136 18)">${box(-18, -10, 36, 20, WHITE, 10, 1.2)}<g transform="rotate(${lean})"><line x1="-10" y1="0" x2="10" y2="0"${ink(2)}/><path d="M${lean >= 0 ? 6 : -6} -3 L${lean >= 0 ? 10 : -10} 0 L${lean >= 0 ? 6 : -6} 3" fill="none"${ink(1.6)}/></g></g>`;
    const last = landed.reduce((m, l)=>Math.max(m, l.t), 0);
    return {
        body: target + pegs + binsSvg + paths + dial + sparkle(tx, binTop - 6, last + 0.2, T),
        T,
        poster: T - 0.8
    };
};
const sliderMatch = (p, x)=>{
    const T = 7.5;
    const t0 = 1.0, t1 = 3.8, doneT = t1 + 0.3;
    let body = '';
    if (p.shape === 'bars') {
        const n = p.sliders.length;
        const bw = Math.min(30, 120 / n - 8);
        const max = Math.max(...p.sliders.map((s)=>s.max));
        const base = 92, H = 64;
        body += `<line x1="12" y1="${base}" x2="148" y2="${base}"${ink(1.6)}/>`;
        p.sliders.forEach((s, i)=>{
            const cx = 80 + (i - (n - 1) / 2) * (120 / n);
            const h0 = s.start / max * H, h1 = p.target[i] / max * H;
            const ti0 = t0 + i * 0.5, ti1 = ti0 + 1.4;
            body += `<rect x="${cx - bw / 2}" y="${base - h1}" width="${bw}" height="${h1}" fill="none" stroke="${INK}" stroke-dasharray="3 2" opacity=".5"/>`;
            body += `<rect x="${cx - bw / 2}" y="${base - h0}" width="${bw}" height="${h0}" fill="${x.c}"${ink(1.4)}>${anim('y', [
                [
                    ti0,
                    base - h0
                ],
                [
                    ti1,
                    base - h1
                ]
            ], T)}${anim('height', [
                [
                    ti0,
                    h0
                ],
                [
                    ti1,
                    h1
                ]
            ], T)}</rect>`;
            body += ticker(cx, base - h1 - 4, [
                [
                    0,
                    ''
                ],
                [
                    ti1,
                    String(p.target[i])
                ]
            ], T, {
                'font-size': 9,
                'text-anchor': 'middle',
                fill: INK,
                'font-weight': 800
            });
            const raw = s.label.replace(/^(.+?)\s*的导数$/, '($1)′').replace(/^(?:The )?[Dd]erivative of (.+)$/, '($1)′').replace(/[，,].*$/, '').trim();
            const lab = short(raw, (120 / n - 2) / 5.5);
            body += txt(cx, base + 11, lab, fit(lab, 120 / n - 2, 8, 5.5));
            body += `<g>${show(ti1, T)}${check(cx + bw / 2, base - h1, ti1, T)}</g>`;
        });
    } else if (p.shape === 'line') {
        const id = `sm${x.skill.id.replace(/[^a-z0-9]/gi, '')}`;
        const P = plane(4, id, {
            x: 30,
            y: 20,
            w: 100,
            h: 72
        });
        const y2 = (m)=>P.Y(Math.max(-12, Math.min(12, m * 4)));
        const s = p.sliders[0];
        const m0 = s.start, m1 = p.target[0];
        body += `<defs>${P.clip}</defs>${P.grid}`;
        const cap = short((p.caption ?? s.label).replace(/\s*(（.*?）|\(.*?\))/g, '').trim(), 120 / 7);
        const csz = fit(cap, 120, 9, 7), cw = Math.min(134, textWidth(cap) * csz + 14);
        body += `${box(80 - cw / 2, 2, cw, 15, YELLOW, 7.5, 1.2)}${txt(80, 13, cap, csz)}`;
        body += `<g clip-path="url(#${id})"><line x1="${P.X(0)}" y1="${P.Y(0)}" x2="${P.X(4)}" y2="${y2(m1)}" stroke="${INK}" stroke-dasharray="3 2" opacity=".45"/><line x1="${P.X(0)}" y1="${P.Y(0)}" x2="${P.X(4)}" y2="${y2(m0)}" stroke="${x.c}" stroke-width="2.8">${anim('y2', [
            [
                t0,
                y2(m0)
            ],
            [
                t1,
                y2(m1)
            ]
        ], T)}</line></g>`;
        const kx = (v)=>30 + (v - s.min) / (s.max - s.min || 1) * 100;
        body += `<line x1="30" y1="104" x2="130" y2="104"${ink(2.4)}/>` + walk([
            [
                0,
                kx(m0),
                104
            ],
            [
                t0,
                kx(m0),
                104
            ],
            [
                t1,
                kx(m1),
                104
            ]
        ], T, `<circle r="5" fill="${WHITE}" stroke="${x.c}" stroke-width="2.4"/>`);
        body += ticker(146, 108, [
            [
                0,
                f1(m0)
            ],
            [
                t1,
                f1(m1)
            ]
        ], T, {
            'font-size': 9,
            'text-anchor': 'middle',
            fill: INK,
            'font-weight': 800
        });
        body += sparkle(P.X(4) - 6, y2(m1), doneT, T);
    } else {
        const [a0, f0] = [
            p.sliders[0]?.start ?? 1,
            p.sliders[1]?.start ?? 1
        ];
        const [a1, fr1] = [
            p.target[0] ?? 2,
            p.target[1] ?? 2
        ];
        const amax = Math.max(...p.sliders.map((s)=>s.max), 1);
        const wave = (a, f)=>{
            const pts = [];
            for(let i = 0; i <= 48; i++){
                const xx = 12 + 136 * i / 48;
                pts.push(`${i ? 'L' : 'M'}${xx.toFixed(1)} ${(52 - a / amax * 30 * Math.sin(i / 48 * f * 2 * Math.PI)).toFixed(1)}`);
            }
            return pts.join(' ');
        };
        body += `<line x1="12" y1="52" x2="148" y2="52"${ink(0.8)} opacity=".4"/>`;
        body += `<path d="${wave(a1, fr1)}" fill="none" stroke="${INK}" stroke-dasharray="3 2" opacity=".45"/>`;
        body += `<path d="${wave(a0, f0)}" fill="none" stroke="${x.c}" stroke-width="2.6">${anim('d', [
            [
                t0,
                wave(a0, f0)
            ],
            [
                t0 + 1.4,
                wave(a1, f0)
            ],
            [
                t1,
                wave(a1, fr1)
            ]
        ], T)}</path>`;
        p.sliders.slice(0, 2).forEach((s, i)=>{
            const y = 94 + i * 14;
            const kx = (v)=>52 + (v - s.min) / (s.max - s.min || 1) * 88;
            const from = i === 0 ? a0 : f0, to = i === 0 ? a1 : fr1;
            const ta = i === 0 ? t0 : t0 + 1.4, tb = i === 0 ? t0 + 1.4 : t1;
            const lab = short(s.label.replace(/\s*[（(].*[）)]/, '').trim(), 46 / 6);
            body += txt(28, y + 3, lab, fit(lab, 46, 8, 6)) + `<line x1="52" y1="${y}" x2="140" y2="${y}"${ink(2)}/>` + walk([
                [
                    0,
                    kx(from),
                    y
                ],
                [
                    ta,
                    kx(from),
                    y
                ],
                [
                    tb,
                    kx(to),
                    y
                ]
            ], T, `<circle r="4.4" fill="${WHITE}" stroke="${x.c}" stroke-width="2.2"/>`);
        });
        body += sparkle(80, 52, doneT, T);
    }
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const sortAlgo = (p, x)=>{
    const T = 8;
    const n = Math.min(9, p.values.length);
    const vals = p.values.slice(0, n);
    const max = Math.max(...vals);
    const slot = 128 / n, bw = Math.min(16, slot * 0.7);
    const sx = (i)=>16 + slot * (i + 0.5);
    const order = vals.map((_, i)=>i);
    const swaps = x.sol.filter((a)=>a.type === 'swap');
    const ts = times(swaps.length, 1.0, 5.2, 0.9);
    const kf = vals.map((_, i)=>[
            [
                0,
                sx(i),
                0
            ]
        ]);
    const flash = vals.map(()=>[
            [
                0,
                x.tint
            ]
        ]);
    swaps.forEach((s, k)=>{
        const a = order[s.i], b = order[s.j];
        [order[s.i], order[s.j]] = [
            b,
            a
        ];
        const t = ts[k];
        kf[a].push([
            t,
            sx(s.i),
            0
        ], [
            t + 0.2,
            sx(s.i),
            -8
        ], [
            t + 0.55,
            sx(s.j),
            -8
        ], [
            t + 0.7,
            sx(s.j),
            0
        ]);
        kf[b].push([
            t,
            sx(s.j),
            0
        ], [
            t + 0.2,
            sx(s.j),
            6
        ], [
            t + 0.55,
            sx(s.i),
            6
        ], [
            t + 0.7,
            sx(s.i),
            0
        ]);
        flash[a].push([
            t,
            YELLOW
        ], [
            t + 0.75,
            x.tint
        ]);
        flash[b].push([
            t,
            YELLOW
        ], [
            t + 0.75,
            x.tint
        ]);
    });
    const doneT = (ts[ts.length - 1] ?? 1) + 0.9;
    const bars = vals.map((v, i)=>{
        const h = 12 + v / max * 66;
        flash[i].push([
            doneT,
            x.c
        ]);
        return walk(kf[i], T, `<rect x="${-bw / 2}" y="${98 - h}" width="${bw}" height="${h}" rx="2"${ink(1.4)} fill="${x.tint}">${swap('fill', flash[i], T)}</rect>${txt(0, 96 - h - 2, String(v), Math.min(9, bw * 0.75))}`);
    }).join('');
    const rule = p.rule === 'adjacent' ? zh(x, '只换相邻', 'neighbours only') : zh(x, '任意两根', 'any two');
    const body = `<line x1="10" y1="98" x2="150" y2="98"${ink(1.8)}/>` + bars + box(6, 104, 62, 13, WHITE, 6.5, 1) + txt(37, 113.5, rule, fit(rule, 56, 8)) + ticker(146, 113.5, [
        [
            0,
            `0`
        ],
        ...ts.map((t, k)=>[
                t + 0.4,
                String(k + 1)
            ])
    ], T, {
        'font-size': 10,
        'text-anchor': 'end',
        fill: INK,
        'font-weight': 800
    }) + txt(118, 113.5, zh(x, '交换', 'swaps'), 8, {
        'text-anchor': 'end'
    }) + `<g>${show(doneT, T)}${txt(80, 14, p.order === 'asc' ? '↗' : '↘', 14, {
        fill: LEAF_DARK
    })}</g>` + sparkle(80, 12, doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
export const MOTIFS_MATH = {
    bits,
    'clock-set': clockSet,
    'fraction-cut': fractionCut,
    'balance-scale': balanceScale,
    'count-tap': countTap,
    'graph-plot': graphPlot,
    'geometry-drag': geometryDrag,
    probability,
    'slider-match': sliderMatch,
    'sort-algo': sortAlgo
};
