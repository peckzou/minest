import { GLASS, GREY, INK, LEAF, LEAF_DARK, ORANGE, PINK, PURPLE, RED, SAND, SEA, SKY, STONE, WHITE, WOOD, YELLOW, box, fit, fitWrap, ink, lines as textLines, short, textWidth, txt } from './ink-art.js';
import { tr } from '../../../school/i18n-en.js';
import { anim, draw, esc, pop, show, sparkle, swap, tf, ticker, turn, walk } from './smil.js';
const zh = (x, z, e)=>x.lang === 'zh' ? z : e;
const times = (count, a, b, most = 0.9)=>{
    const step = count > 1 ? Math.min(most, (b - a) / (count - 1)) : 0;
    return Array.from({
        length: count
    }, (_, i)=>a + i * step);
};
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const formula = (f)=>f.replace(/(?<=[A-Za-z)])(\d+)/g, (d)=>[
            ...d
        ].map((c)=>SUB[Number(c)]).join(''));
const ATOM = {
    H: WHITE,
    O: RED,
    C: '#5a5048',
    N: GLASS,
    Na: PURPLE,
    Mg: LEAF,
    Al: GREY,
    Fe: ORANGE,
    Cl: LEAF_DARK,
    He: PINK,
    K: PURPLE,
    S: YELLOW,
    Ca: STONE,
    Cu: ORANGE
};
const atomFill = (el)=>ATOM[el] ?? SAND;
const atomBalance = (p, x)=>{
    const T = 8.5;
    const all = [
        ...p.reactants,
        ...p.products
    ];
    const nr = p.reactants.length;
    const steps = [];
    const top = Math.max(...p.answer);
    for(let n = 2; n <= top; n++)all.forEach((_, i)=>p.answer[i] >= n && steps.push({
            i,
            n
        }));
    const ts = times(steps.length, 1.0, 5.0, 0.7);
    const doneT = (ts[ts.length - 1] ?? 1) + 0.6;
    const terms = all.map((sp, i)=>textWidth(`${p.answer[i]}${formula(sp.f)}`) * 1.08);
    const opW = (i)=>i === nr - 1 ? 1.9 : i < all.length - 1 ? 1.2 : 0;
    const units = terms.reduce((a, w, i)=>a + w + opW(i), 0);
    const es = Math.min(12.5, 150 / units);
    const termX = [];
    let arrowX = 80;
    let cxe = 80 - units * es / 2;
    terms.forEach((w, i)=>{
        termX.push(cxe + w * es / 2);
        cxe += w * es;
        if (i === nr - 1) arrowX = cxe + opW(i) * es / 2;
        cxe += opW(i) * es;
    });
    const colX = (i)=>termX[i];
    let body = '';
    all.forEach((sp, i)=>{
        const cx = colX(i);
        const els = Object.entries(sp.atoms).flatMap(([el, k])=>Array(k).fill(el));
        const r = els.length > 4 ? 3.2 : 3.9;
        const LAY = {
            1: [
                [
                    0,
                    0
                ]
            ],
            2: [
                [
                    -0.55,
                    0
                ],
                [
                    0.55,
                    0
                ]
            ],
            3: [
                [
                    0,
                    -0.5
                ],
                [
                    -0.62,
                    0.45
                ],
                [
                    0.62,
                    0.45
                ]
            ],
            4: [
                [
                    -0.55,
                    -0.55
                ],
                [
                    0.55,
                    -0.55
                ],
                [
                    -0.55,
                    0.55
                ],
                [
                    0.55,
                    0.55
                ]
            ]
        };
        const lay = (k)=>LAY[k] ?? [
                [
                    0,
                    0
                ],
                ...Array.from({
                    length: k - 1
                }, (_, j)=>[
                        Math.cos(j / (k - 1) * Math.PI * 2) * 1.05,
                        Math.sin(j / (k - 1) * Math.PI * 2) * 0.85
                    ])
            ];
        const order = els.length > 4 ? [
            ...els
        ].sort((a, b)=>(Object.values(sp.atoms).length > 1 && sp.atoms[a] === 1 ? -1 : 0) - (Object.values(sp.atoms).length > 1 && sp.atoms[b] === 1 ? -1 : 0)) : els;
        const cluster = lay(order.length).map(([ax, ay], j)=>`<circle cx="${(ax * r * 1.7).toFixed(1)}" cy="${(ay * r * 1.7).toFixed(1)}" r="${r}" fill="${atomFill(order[j])}"${ink(1)}/>`).join('');
        for(let u = 0; u < p.answer[i]; u++){
            const y = 50 - u * 12;
            const t = u === 0 ? 0 : ts[steps.findIndex((s)=>s.i === i && s.n === u + 1)];
            body += u === 0 ? `<g transform="translate(${cx} ${y})">${cluster}</g>` : pop(cx, y, t, T, cluster);
        }
    });
    const ey = 76;
    all.forEach((sp, i)=>{
        const cx = colX(i);
        const f = formula(sp.f);
        const states = [
            [
                0,
                1
            ]
        ];
        steps.forEach((st, k)=>st.i === i && states.push([
                ts[k] + 0.05,
                st.n
            ]));
        const size = es;
        states.forEach(([t, c], j)=>{
            const next = states[j + 1]?.[0] ?? T;
            const kf = t <= 0 ? [
                [
                    0,
                    1
                ],
                [
                    next,
                    0
                ]
            ] : [
                [
                    0,
                    0
                ],
                [
                    t,
                    1
                ],
                [
                    next,
                    0
                ]
            ];
            body += `<text x="${cx}" y="${ey}" font-size="${size}" text-anchor="middle" font-weight="800" fill="${INK}">${anim('opacity', kf, T, 'discrete')}${c > 1 ? `<tspan fill="${x.c}">${c}</tspan>` : ''}${esc(f)}</text>`;
        });
        if (i < all.length - 1 && i !== nr - 1) body += txt(cx + terms[i] * es / 2 + opW(i) * es / 2, ey, '+', Math.min(11, es));
    });
    body += txt(arrowX, ey, '→', Math.min(13, es * 1.15));
    const els = [
        ...new Set(all.flatMap((s)=>Object.keys(s.atoms)))
    ];
    const count = (el, side, off, upto)=>side.reduce((n, s, i)=>n + (s.atoms[el] ?? 0) * Math.min(p.answer[i + off], Math.max(1, coefAt(i + off, upto))), 0);
    const coefAt = (i, upto)=>{
        let c = 1;
        steps.forEach((s, k)=>s.i === i && ts[k] <= upto && (c = s.n));
        return c;
    };
    const ew = 152 / els.length;
    els.forEach((el, j)=>{
        const cx = 4 + ew * (j + 0.5);
        const marks = [
            0,
            ...ts.map((t)=>t + 0.06)
        ];
        const val = (t)=>`${count(el, p.reactants, 0, t)} : ${count(el, p.products, nr, t)}`;
        const k = els.length >= 3 ? 0.82 : 1;
        body += `<circle cx="${cx - 18 * k}" cy="101" r="5" fill="${atomFill(el)}"${ink(1)}/>` + txt(cx - 18 * k, 103.3, el, el.length > 1 ? 5 : 6.5);
        body += ticker(cx + 2 * k, 104.5, marks.map((t)=>[
                t,
                val(t)
            ]), T, {
            'font-size': 10 * k,
            'text-anchor': 'middle',
            fill: INK,
            'font-weight': 800
        });
        body += `<g>${show(doneT, T)}<circle cx="${cx + 20 * k}" cy="101" r="4.4" fill="${LEAF_DARK}"/><path d="M${cx + 20 * k - 2.4} 101 l1.8 1.8 l3 -3.4" fill="none" stroke="${WHITE}" stroke-width="1.6"/></g>`;
    });
    body += sparkle(80, 70, doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const NICE = {
    种子: '🌰',
    水: '💧',
    阳光: '☀️',
    石头: '🪨',
    小芽: '🌱',
    花: '🌸',
    土: '🟫',
    风: '🌬️'
};
for (const [k, v] of Object.entries({
    ...NICE
}))NICE[tr(k, 'en')] = v;
const elementMerge = (p, x)=>{
    const T = 8.5;
    const need = new Set([
        p.goal
    ]);
    let grew = true;
    while(grew){
        grew = false;
        for (const [a, b, o] of p.recipes)if (need.has(o) && (!need.has(a) || !need.has(b))) need.add(a), need.add(b), grew = true;
    }
    const have = [
        ...p.items
    ];
    const chain = [];
    for(let guard = 0; guard < 12 && !have.includes(p.goal); guard++){
        const r = p.recipes.find(([a, b, o])=>need.has(o) && !chain.includes([
                a,
                b,
                o
            ]) && have.includes(a) && (a !== b ? have.includes(b) : have.filter((h)=>h === a).length > 1));
        if (!r) break;
        have.splice(have.indexOf(r[0]), 1);
        have.splice(have.indexOf(r[1]), 1);
        have.push(r[2]);
        chain.push(r);
    }
    const n = p.items.length;
    const slot = 150 / n;
    const bubbles = p.items.map((label, i)=>({
            label,
            x: 5 + slot * (i + 0.5),
            y: 38 + i % 2 * 14,
            born: 0,
            gone: T
        }));
    const ts = times(chain.length, 1.0, 5.4, 1.4);
    const moves = new Map(bubbles.map((b)=>[
            b,
            [
                [
                    0,
                    b.x,
                    b.y
                ]
            ]
        ]));
    chain.forEach(([a, b, o], k)=>{
        const t = ts[k];
        const live = bubbles.filter((q)=>q.born <= t && q.gone > t);
        const A = live.find((q)=>q.label === a);
        const Bb = live.find((q)=>q.label === b && q !== A);
        if (!A || !Bb) return;
        const last = (q)=>{
            const m = moves.get(q);
            const l = m[m.length - 1];
            return [
                l[1],
                l[2]
            ];
        };
        const [ax, ay] = last(A), [bx, by] = last(Bb);
        const mx = (ax + bx) / 2, my = Math.min(ay + 30, Math.max(ay, by) + 20, 96);
        moves.get(A).push([
            t,
            ax,
            ay
        ], [
            t + 0.6,
            mx,
            my
        ]);
        moves.get(Bb).push([
            t,
            bx,
            by
        ], [
            t + 0.6,
            mx,
            my
        ]);
        A.gone = t + 0.62;
        Bb.gone = t + 0.62;
        const nb = {
            label: o,
            x: mx,
            y: my,
            born: t + 0.62,
            gone: T
        };
        bubbles.push(nb);
        moves.set(nb, [
            [
                0,
                mx,
                my
            ]
        ]);
    });
    const goalB = bubbles.find((b)=>b.label === p.goal && b.born > 0);
    if (goalB) moves.get(goalB).push([
        goalB.born + 0.5,
        goalB.x,
        goalB.y
    ], [
        goalB.born + 1.1,
        80,
        76
    ]);
    const doneT = goalB ? goalB.born + 1.1 : T - 2;
    const face = (b, big)=>{
        const em = NICE[b.label];
        const r = big ? 17 : 10.5;
        const chem = /^[A-Z][A-Za-z0-9]*$/.test(b.label);
        const fill = chem ? b.label.length <= 2 ? atomFill(b.label) : x.tint : WHITE;
        const label = chem ? formula(b.label) : b.label;
        return `<circle r="${r}" fill="${fill}"${ink(1.6)}/>` + (em ? `<text y="${big ? 6 : 4.5}" font-size="${big ? 17 : 12}" text-anchor="middle">${em}</text>` : txt(0, big ? 4.5 : 3.6, label, fit(label, r * 1.5, big ? 12 : 9), fill === RED || fill === '#5a5048' ? {
            fill: WHITE
        } : {}));
    };
    const useful = new Set(chain.flatMap(([a, b])=>[
            a,
            b
        ]));
    let body = '';
    bubbles.forEach((b)=>{
        const kf = moves.get(b);
        const big = b === goalB;
        const opacity = b.born > 0 ? [
            [
                0,
                0
            ],
            [
                b.born - 0.05,
                0
            ],
            [
                b.born,
                1
            ]
        ] : [
            [
                0,
                1
            ]
        ];
        if (b.gone < T) opacity.push([
            b.gone - 0.05,
            1
        ], [
            b.gone,
            0
        ]);
        const inner = big ? `<g>${tf('scale', [
            [
                0,
                1
            ],
            [
                b.born + 0.5,
                1
            ],
            [
                b.born + 1.1,
                1.25
            ]
        ], T)}${face(b, true)}</g>` : face(b, false);
        const dim = b.born === 0 && !useful.has(b.label) && b.gone === T ? anim('opacity', [
            [
                0,
                1
            ],
            [
                1.0,
                1
            ],
            [
                1.5,
                0.35
            ]
        ], T, 'linear') : anim('opacity', opacity, T, 'linear');
        body += `<g>${dim}${walk(kf, T, inner)}</g>`;
        if (b.born > 0) body += sparkle(b.x, b.y, b.born, T, YELLOW, 12);
    });
    const nm = (s)=>NICE[s] ?? formula(s);
    const lines = [
        [
            0,
            ''
        ],
        ...chain.map(([a, b, o], k)=>[
                ts[k],
                `${nm(a)} + ${nm(b)} → ${nm(o)}`
            ])
    ];
    body += box(20, 3, 120, 17, WHITE, 8.5, 1.1) + ticker(80, 15.5, lines, T, {
        'font-size': 10,
        'text-anchor': 'middle',
        fill: INK,
        'font-weight': 800
    });
    body += sparkle(80, 80, doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const BASE = {
    A: RED,
    T: YELLOW,
    U: ORANGE,
    G: LEAF,
    C: SEA
};
const dnaPair = (p, x)=>{
    const T = 8;
    const s = [
        ...p.strand.toUpperCase()
    ].slice(0, 10);
    const pair = (b)=>b === 'A' ? p.rna ? 'U' : 'T' : b === 'T' ? 'A' : b === 'U' ? 'A' : b === 'G' ? 'C' : 'G';
    const n = s.length;
    const w = Math.min(17, 144 / n);
    const x0 = 80 - w * (n - 1) / 2;
    const ts = times(p.hidden.length, 1.0, 4.8, 0.85);
    const doneT = (ts[ts.length - 1] ?? 1) + 0.6;
    let body = '';
    const wave = (y, ph)=>{
        const pts = [];
        for(let i = 0; i <= 20; i++){
            const xx = x0 - w * 0.7 + (n - 1 + 1.4) * w * i / 20;
            pts.push(`${i ? 'L' : 'M'}${xx.toFixed(1)} ${(y + Math.sin(i / 3 + ph) * 2).toFixed(1)}`);
        }
        return pts.join(' ');
    };
    body += `<path d="${wave(30, 0)}" fill="none" stroke="${INK}" stroke-width="3">${anim('d', [
        [
            0,
            wave(30, 0)
        ],
        [
            T / 2,
            wave(30, 1.5)
        ],
        [
            T,
            wave(30, 0)
        ]
    ], T)}</path>`;
    body += `<path d="${wave(92, 1)}" fill="none" stroke="${INK}" stroke-width="3">${anim('d', [
        [
            0,
            wave(92, 1)
        ],
        [
            T / 2,
            wave(92, 2.5)
        ],
        [
            T,
            wave(92, 1)
        ]
    ], T)}</path>`;
    s.forEach((b, i)=>{
        const cx = x0 + i * w;
        const q = pair(b);
        const hid = p.hidden.indexOf(i);
        const t = hid >= 0 ? ts[hid] : 0;
        body += `<rect x="${cx - w * 0.38}" y="32" width="${w * 0.76}" height="22" rx="2" fill="${BASE[b] ?? GREY}"${ink(1.2)}/>` + txt(cx, 46, b, Math.min(10, w * 0.6));
        body += `<line x1="${cx}" y1="55" x2="${cx}" y2="67" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 2"${hid >= 0 ? ` opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                t + 0.35,
                0
            ],
            [
                t + 0.45,
                1
            ]
        ], T, 'linear')}</line>` : '/>'}`;
        const tile = `<rect x="${-w * 0.38}" y="0" width="${w * 0.76}" height="22" rx="2" fill="${BASE[q] ?? GREY}"${ink(1.2)}/>` + txt(0, 14, q, Math.min(10, w * 0.6));
        if (hid >= 0) {
            body += `<rect x="${cx - w * 0.38}" y="68" width="${w * 0.76}" height="22" rx="2" fill="none" stroke="${INK}" stroke-dasharray="2 2" opacity=".5"/>`;
            body += walk([
                [
                    0,
                    cx + 6,
                    120
                ],
                [
                    t - 0.45,
                    cx + 6,
                    120
                ],
                [
                    t,
                    cx,
                    68
                ]
            ], T, tile, 'out');
            body += sparkle(cx, 79, t + 0.02, T, YELLOW, 9);
        } else body += `<g transform="translate(${cx} 68)">${tile}</g>`;
    });
    const lab = p.rna ? 'mRNA' : 'DNA';
    body += `<g>${box(4, 4, 34, 15, x.tint, 7.5, 1.1)}${txt(21, 14.5, lab, 9)}</g>` + `<g>${show(doneT, T)}${txt(150, 14.5, '✓', 13, {
        fill: LEAF_DARK,
        'text-anchor': 'end'
    })}</g>`;
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const symbol = (pt, lit)=>{
    if (pt.t === 'battery') return `<rect x="-10" y="-8" width="20" height="16" fill="${PAPER_BG}" stroke="none"/><line x1="-3" y1="-9" x2="-3" y2="9"${ink(2.4)}/><line x1="3" y1="-5" x2="3" y2="5"${ink(4)}/>${txt(0, -12, `${pt.v}V`, 8)}`;
    if (pt.t === 'bulb') return `<circle r="10" fill="${YELLOW}" opacity="0">${lit}</circle><circle r="7" fill="${WHITE}"${ink(1.8)}/><path d="M-5 -5 L5 5 M5 -5 L-5 5"${ink(1.4)}/>${txt(0, -12, `${pt.r}Ω`, 8)}`;
    if (pt.t === 'resistor') return `<rect x="-11" y="-5" width="22" height="10" fill="${SAND}"${ink(1.8)}/>${txt(0, -9, `${pt.r}Ω`, 8)}`;
    return `<circle cx="-7" r="2"/><line x1="-7" y1="0" x2="7" y2="0"${ink(2)}/>`;
};
const PAPER_BG = '#f2ede3';
const circuit = (p, x)=>{
    const T = 8;
    const placed = x.sol.filter((a)=>a.type === 'place').map((a)=>({
            part: p.parts[a.part],
            slot: a.slot
        }));
    const ts = times(placed.length, 0.9, 3.4, 0.9);
    const flowT = (ts[ts.length - 1] ?? 1) + 0.8;
    const X0 = 26, X1 = 134, Y0 = 30, Y1 = 92;
    const loop = `M${X0} ${Y0} L${X1} ${Y0} L${X1} ${Y1} L${X0} ${Y1} Z`;
    const spots = [
        [
            (X0 * 2 + X1) / 3,
            Y0,
            0
        ],
        [
            (X0 + X1 * 2) / 3,
            Y0,
            0
        ],
        [
            X1,
            (Y0 + Y1) / 2,
            90
        ],
        [
            (X0 + X1) / 2,
            Y1,
            0
        ],
        [
            X0,
            (Y0 + Y1) / 2,
            90
        ]
    ];
    const V = placed.reduce((s, q)=>s + (q.part.t === 'battery' ? q.part.v ?? 0 : 0), 0);
    const R = placed.reduce((s, q)=>s + (q.part.t !== 'battery' ? q.part.r ?? 0 : 0), 0);
    let body = `<path d="${loop}" fill="none"${ink(2.2)}/>`;
    placed.forEach((q, k)=>{
        const [sx, sy, rot] = spots[Math.min(spots.length - 1, q.slot)];
        const lit = anim('opacity', [
            [
                0,
                0
            ],
            [
                flowT,
                0
            ],
            [
                flowT + 0.3,
                0.75
            ]
        ], T, 'linear');
        body += `<g transform="translate(${sx} ${sy})"><rect x="-12" y="-6" width="24" height="12" fill="${PAPER_BG}" opacity="1"/></g>`;
        body += pop(sx, sy, ts[k], T, `<g transform="rotate(${rot})">${symbol(q.part, lit)}</g>`);
    });
    const dots = Array.from({
        length: 10
    }, (_, i)=>`<circle r="2.2" fill="${x.c}" opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                flowT,
                0
            ],
            [
                flowT + 0.2,
                1
            ]
        ], T, 'linear')}<animateMotion dur="${T / 4}s" repeatCount="indefinite" begin="${-i * T / 40}s" path="${loop}"/></circle>`).join('');
    body += dots;
    const I = R > 0 ? Math.round(V / R * 100) / 100 : p.goal;
    body += box(52, 52, 56, 22, WHITE, 11, 1.4) + ticker(80, 67, [
        [
            0,
            '0 A'
        ],
        [
            flowT,
            `${I} A`
        ]
    ], T, {
        'font-size': 12,
        'text-anchor': 'middle',
        fill: INK,
        'font-weight': 800
    });
    body += `<g>${show(flowT + 0.2, T)}${txt(80, 112, `${V}V ÷ ${R}Ω = ${I}A`, 10, {
        fill: x.c
    })}</g>` + sparkle(80, 63, flowT + 0.2, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const launch = (p, x)=>{
    const T = 7.5;
    const fire = x.sol.find((a)=>a.type === 'fire') ?? {
        angle: 45,
        power: Math.sqrt(p.distance * p.g)
    };
    const a = fire.angle * Math.PI / 180, v = fire.power;
    const range = v * v * Math.sin(2 * a) / p.g;
    const apex = v * v * Math.sin(a) ** 2 / (2 * p.g);
    const gx = 18, gy = 100;
    const s = Math.min(118 / Math.max(range, p.distance + p.width), 70 / Math.max(apex, 1));
    const place = p.place ?? '';
    const moon = /月/.test(place) || /moon/i.test(place), mars = /火/.test(place) || /mars/i.test(place);
    const ground = moon ? STONE : mars ? '#e0a184' : LEAF;
    const sky = moon ? '#2f2a3a' : mars ? '#f3d2b5' : SKY;
    const pts = [];
    const tFlight = 2 * v * Math.sin(a) / p.g;
    for(let i = 0; i <= 16; i++){
        const tt = tFlight * i / 16;
        pts.push([
            gx + v * Math.cos(a) * tt * s,
            gy - (v * Math.sin(a) * tt - 0.5 * p.g * tt * tt) * s
        ]);
    }
    const t0 = 1.6, t1 = 3.6;
    const path = pts.map(([px, py], i)=>`${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
    const tx = gx + p.distance * s, tw = Math.max(6, p.width * s);
    let body = `<rect width="160" height="120" fill="${sky}" opacity="${moon ? 1 : 0.55}"/>`;
    if (moon) body += [
        12,
        40,
        70,
        120,
        140
    ].map((sx, i)=>`<circle cx="${sx}" cy="${10 + i % 3 * 9}" r=".9" fill="${WHITE}"/>`).join('');
    body += `<rect x="0" y="${gy}" width="160" height="20" fill="${ground}"${ink(1.4)}/>`;
    body += `<rect x="${tx - tw / 2}" y="${gy - 3}" width="${tw}" height="5" fill="${RED}"${ink(1)}/><line x1="${tx}" y1="${gy - 3}" x2="${tx}" y2="${gy - 20}"${ink(1.4)}/><path d="M${tx} ${gy - 20} l10 3 l-10 3 Z" fill="${RED}"${ink(1)}/>`;
    body += `<path d="${path}" fill="none" stroke="${moon ? WHITE : INK}" stroke-width="1.3" opacity=".75"${draw(260, t0, t1, T)}</path>`;
    body += turn([
        [
            0,
            0
        ],
        [
            0.4,
            0
        ],
        [
            1.3,
            -fire.angle
        ]
    ], gx, gy - 4, T, `<rect x="${gx - 2}" y="${gy - 8}" width="18" height="8" rx="3" fill="${INK}"/>`);
    body += `<circle cx="${gx}" cy="${gy - 2}" r="6" fill="${WOOD}"${ink(1.4)}/>`;
    body += `<g>${show(0.5, T)}${txt(gx + 26, gy - 8, `${fire.angle}°`, 8, {
        fill: INK
    })}</g>`;
    const kf = pts.map(([px, py], i)=>[
            t0 + (t1 - t0) * i / 16,
            px,
            py
        ]);
    body += `<g>${anim('opacity', [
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
    ], T, 'linear')}${walk([
        [
            0,
            gx,
            gy - 4
        ],
        ...kf
    ], T, `<circle r="3.4" fill="${moon ? YELLOW : INK}"/>`, 'linear')}</g>`;
    body += sparkle(tx, gy - 2, t1, T, YELLOW, 14);
    const chip = `${short(place, 5)} g=${p.g}`;
    body += box(4, 4, 74, 15, WHITE, 7.5, 1.1) + txt(41, 14.5, chip, fit(chip, 68, 9));
    body += `<g>${show(t1, T)}${box(112, 4, 44, 15, YELLOW, 7.5, 1.1)}${txt(134, 14.5, `${p.distance} m`, 9)}</g>`;
    return {
        body,
        T,
        poster: T - 0.8
    };
};
const leverPulley = (p, x)=>{
    const T = 8;
    const set = x.sol.find((a)=>a.type === 'set')?.n ?? p.start;
    const t0 = 1.0, t1 = 2.6, t2 = 3.4, t3 = 4.8;
    let body = '';
    if (p.mode === 'lever') {
        const len = p.len ?? 10;
        const X0 = 14, W = 132, gy = 92;
        const at = (n)=>X0 + n / len * W;
        const f0 = at(p.start), f1 = at(set);
        const tilt = -10;
        const plank = `<rect x="${X0}" y="${gy - 24}" width="${W}" height="6" rx="2" fill="${WOOD}"${ink(1.6)}/>` + `<rect x="${X0 + 2}" y="${gy - 42}" width="20" height="18" rx="2" fill="${GREY}"${ink(1.6)}/>${txt(X0 + 12, gy - 30, `${p.load}`, 8)}`;
        body += `<line x1="4" y1="${gy}" x2="156" y2="${gy}"${ink(1.8)}/>`;
        body += walk([
            [
                0,
                f0,
                gy
            ],
            [
                t0,
                f0,
                gy
            ],
            [
                t1,
                f1,
                gy
            ]
        ], T, `<path d="M-9 0 L0 -18 L9 0 Z" fill="${x.c}"${ink(1.6)}/>`);
        body += turn([
            [
                0,
                0
            ],
            [
                t2,
                0
            ],
            [
                t3,
                tilt
            ]
        ], f1, gy - 18, T, plank);
        body += walk([
            [
                0,
                X0 + W - 6,
                gy - 52
            ],
            [
                t2,
                X0 + W - 6,
                gy - 52
            ],
            [
                t3,
                X0 + W - 6,
                gy - 36
            ]
        ], T, `<path d="M0 -12 L0 4 M-4 0 L0 5 L4 0" fill="none" stroke="${RED}" stroke-width="2.6"/>${txt(0, -15, `${p.effort}`, 8, {
            fill: RED
        })}`);
        body += `<line x1="${X0}" y1="${gy - 58}" x2="${X0 + 34}" y2="${gy - 58}" stroke="${LEAF_DARK}" stroke-dasharray="3 2" stroke-width="1.4"/>`;
    } else {
        const n = Math.max(1, Math.min(4, set));
        const gy = 104;
        body += `<rect x="10" y="6" width="140" height="7" fill="${WOOD}"${ink(1.6)}/>`;
        const wheelX = (i)=>80 + (i - (n - 1) / 2) * 24;
        let wheels = '';
        for(let i = 0; i < n; i++){
            const wx = wheelX(i);
            const k = [
                [
                    0,
                    0
                ],
                [
                    t0 + i * 0.35,
                    0
                ],
                [
                    t0 + i * 0.35 + 0.01,
                    1
                ]
            ];
            wheels += `<g opacity="${i < p.start ? 1 : 0}">${i < p.start ? '' : anim('opacity', k, T, 'discrete')}<line x1="${wx - 7}" y1="13" x2="${wx - 7}" y2="60"${ink(1.2)}/><line x1="${wx + 7}" y1="13" x2="${wx + 7}" y2="60"${ink(1.2)}/><circle cx="${wx}" cy="60" r="7" fill="${WHITE}"${ink(1.8)}/><circle cx="${wx}" cy="60" r="1.6" fill="${INK}"/></g>`;
        }
        const load = `<line x1="80" y1="60" x2="80" y2="72"${ink(1.4)}/><rect x="64" y="72" width="32" height="20" rx="2" fill="${GREY}"${ink(1.6)}/>${txt(80, 86, `${p.load}`, 9)}`;
        body += walk([
            [
                0,
                0,
                0
            ],
            [
                t2,
                0,
                0
            ],
            [
                t3,
                0,
                -10
            ]
        ], T, wheels + load);
        body += `<line x1="4" y1="${gy}" x2="156" y2="${gy}"${ink(1.8)}/>`;
        body += ticker(140, 40, [
            [
                0,
                `${p.start}×`
            ],
            [
                t0 + 0.2,
                `${n}×`
            ]
        ], T, {
            'font-size': 12,
            'text-anchor': 'middle',
            fill: x.c,
            'font-weight': 800
        });
        body += walk([
            [
                0,
                140,
                70
            ],
            [
                t2,
                140,
                70
            ],
            [
                t3,
                140,
                84
            ]
        ], T, `<path d="M0 -12 L0 4 M-4 0 L0 5 L4 0" fill="none" stroke="${RED}" stroke-width="2.6"/>${txt(0, 15, `${p.effort}`, 8, {
            fill: RED
        })}`);
    }
    body += `<g>${show(t3, T)}${box(4, 4, 70, 15, YELLOW, 7.5, 1.1)}${txt(39, 14.5, `${p.load} ⟵ ${p.effort}`, 9)}</g>` + sparkle(40, 30, t3, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const SEASON = [
    {
        zh: '夏',
        en: 'June'
    },
    {
        zh: '秋',
        en: 'Sept'
    },
    {
        zh: '冬',
        en: 'Dec'
    },
    {
        zh: '春',
        en: 'Mar'
    }
];
const orbitSim = (p, x)=>{
    const T = 8;
    const target = x.sol.find((a)=>a.type === 'set')?.v ?? p.target;
    let body = '';
    const sun = (cx, cy, r)=>turn([
            [
                0,
                0
            ],
            [
                T,
                90
            ]
        ], cx, cy, T, Array.from({
            length: 8
        }, (_, i)=>`<line x1="${cx}" y1="${cy - r - 2}" x2="${cx}" y2="${cy - r - 6}" stroke="${ORANGE}" stroke-width="2" transform="rotate(${i * 45} ${cx} ${cy})"/>`).join(''), 'linear') + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${YELLOW}"${ink(1.6)}/>`;
    if (p.mode === 'kepler') {
        const cx = 62, cy = 62;
        const R = (a)=>8 + a * 5.4;
        const t0 = 0.8, t1 = 2.2;
        body += `<circle cx="${cx}" cy="${cy}" r="${R(1)}" fill="none" stroke="${INK}" stroke-dasharray="2 2" opacity=".5"/>`;
        body += `<circle cx="${cx}" cy="${cy}" r="${R(p.start)}" fill="none" stroke="${x.c}" stroke-width="1.4">${anim('r', [
            [
                t0,
                R(p.start)
            ],
            [
                t1,
                R(target)
            ]
        ], T)}</circle>`;
        body += sun(cx, cy, 7);
        body += `<g>${tf('rotate', [
            [
                0,
                `0 ${cx} ${cy}`
            ],
            [
                T,
                `${-360 * 2} ${cx} ${cy}`
            ]
        ], T, 'linear')}<circle cx="${cx + R(1)}" cy="${cy}" r="3" fill="${GLASS}"${ink(1)}/></g>`;
        const laps = 2 / Math.pow(target, 1.5);
        body += `<g>${tf('rotate', [
            [
                0,
                `0 ${cx} ${cy}`
            ],
            [
                t1,
                `0 ${cx} ${cy}`
            ],
            [
                T,
                `${-360 * laps * ((T - t1) / T)} ${cx} ${cy}`
            ]
        ], T, 'linear')}${walk([
            [
                0,
                cx + R(p.start),
                cy
            ],
            [
                t0,
                cx + R(p.start),
                cy
            ],
            [
                t1,
                cx + R(target),
                cy
            ]
        ], T, `<circle r="5" fill="${ORANGE}"${ink(1.4)}/>`)}</g>`;
        const yrs = Math.round(Math.pow(target, 1.5) * 10) / 10;
        body += box(116, 30, 40, 54, WHITE, 6, 1.2) + txt(136, 46, `a=${target}`, 10) + `<line x1="122" y1="54" x2="150" y2="54"${ink(1)}/>` + txt(136, 72, `${yrs}${zh(x, '年', 'y')}`, 11, {
            fill: x.c
        });
        body += sparkle(136, 64, t1 + 0.2, T);
    } else if (p.mode === 'moon') {
        const cx = 64, cy = 60, R = 36;
        const t0 = 1.0, t1 = 3.6;
        body += `<g>${[
            30,
            50,
            70,
            90
        ].map((y)=>`<line x1="2" y1="${y}" x2="16" y2="${y}" stroke="${ORANGE}" stroke-width="2"/><path d="M12 ${y - 3} L17 ${y} L12 ${y + 3}" fill="none" stroke="${ORANGE}" stroke-width="2"/>`).join('')}</g>`;
        body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${INK}" stroke-dasharray="2 3" opacity=".5"/>`;
        body += `<circle cx="${cx}" cy="${cy}" r="10" fill="${GLASS}"${ink(1.6)}/><path d="M${cx} ${cy - 10} A10 10 0 0 1 ${cx} ${cy + 10} Z" fill="${INK}" opacity=".35"/>`;
        const ang = (e)=>180 + e;
        let d = target - p.start;
        if (d < 0) d += 360;
        const moonAt = (e)=>`<circle cx="${cx + R}" cy="${cy}" r="6" fill="${STONE}"${ink(1.2)}/><path d="M${cx + R} ${cy - 6} A6 6 0 0 0 ${cx + R} ${cy + 6} Z" fill="${INK}" opacity=".55" transform="rotate(${-ang(e)} ${cx + R} ${cy})"/>`;
        body += turn([
            [
                0,
                -ang(p.start)
            ],
            [
                t0,
                -ang(p.start)
            ],
            [
                t1,
                -ang(p.start) - d
            ]
        ], cx, cy, T, moonAt(0));
        const phase = (e)=>{
            const k = Math.cos(e * Math.PI / 180);
            const rx = Math.abs(k) * 14;
            const lit = e % 360 <= 180 ? 1 : 0;
            return `<circle r="14" fill="#3d3550"/><path d="M0 -14 A14 14 0 0 ${lit} 0 14 A${rx.toFixed(1)} 14 0 0 ${k > 0 ? lit ? 0 : 1 : lit} 0 -14 Z" fill="${YELLOW}"/>`;
        };
        body += `<g transform="translate(136 40)">${box(-20, -20, 40, 40, '#2f2a3a', 8, 1.2)}<g>${swap('opacity', [
            [
                0,
                1
            ],
            [
                t1,
                0
            ]
        ], T)}${phase(p.start)}</g><g opacity="0">${swap('opacity', [
            [
                0,
                0
            ],
            [
                t1,
                1
            ]
        ], T)}${phase(target)}</g></g>`;
        const nm = target === 0 ? zh(x, '新月', 'New') : target === 90 ? zh(x, '上弦', '1st Q') : target === 180 ? zh(x, '满月', 'Full') : target === 270 ? zh(x, '下弦', 'Last Q') : `${target}°`;
        body += `<g>${show(t1, T)}${txt(136, 76, nm, 10, {
            fill: x.c
        })}</g>` + sparkle(136, 40, t1, T);
    } else {
        const cx = 74, cy = 60, rx = 56, ry = 30;
        const t0 = 1.0, t1 = 3.8;
        body += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-dasharray="2 3" opacity=".55"/>` + sun(cx, cy, 9);
        const pos = (s)=>[
                [
                    cx + rx,
                    cy
                ],
                [
                    cx,
                    cy + ry
                ],
                [
                    cx - rx,
                    cy
                ],
                [
                    cx,
                    cy - ry
                ]
            ][(s % 4 + 4) % 4];
        const path = [
            [
                0,
                ...pos(p.start)
            ],
            [
                t0,
                ...pos(p.start)
            ]
        ];
        let s = p.start;
        const stepsN = ((target - p.start) % 4 + 4) % 4;
        for(let k = 1; k <= stepsN; k++){
            const a0 = [
                0,
                90,
                180,
                270
            ][s % 4], a1 = a0 + 90;
            const mid = (a0 + a1) / 2 * (Math.PI / 180);
            path.push([
                t0 + (t1 - t0) * (k - 0.5) / stepsN,
                cx + Math.cos(mid) * rx,
                cy + Math.sin(mid) * ry
            ]);
            s = (s + 1) % 4;
            path.push([
                t0 + (t1 - t0) * k / stepsN,
                ...pos(s)
            ]);
        }
        body += walk(path, T, `<circle r="7" fill="${GLASS}"${ink(1.4)}/><line x1="-4" y1="10" x2="4" y2="-10"${ink(1.6)}/><path d="M-7 0 A7 7 0 0 1 7 0" fill="${LEAF}" opacity=".6"/>`, 'linear');
        const sn = SEASON[(target % 4 + 4) % 4];
        body += `<g>${show(t1, T)}${box(118, 4, 38, 16, YELLOW, 8, 1.1)}${txt(137, 15.5, zh(x, `${sn.zh}天`, sn.en), 9)}</g>` + sparkle(...pos(target), t1, T);
    }
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const waveTune = (p, x)=>{
    const T = 8;
    const t0 = 1.0, t1 = 2.4, t2 = 3.8;
    const path = (w, y, h, add)=>{
        const pts = [];
        for(let i = 0; i <= 48; i++){
            const u = i / 48;
            let v = w.amp * Math.sin(u * w.freq * 2 * Math.PI);
            if (add) v += add.amp * Math.sin(u * add.freq * 2 * Math.PI);
            pts.push(`${i ? 'L' : 'M'}${(30 + 124 * u).toFixed(1)} ${(y - v / (p.ampMax * (add ? 2 : 1)) * h).toFixed(1)}`);
        }
        return pts.join(' ');
    };
    const mid = {
        amp: p.target.amp,
        freq: p.start.freq
    };
    const lab = (y, s)=>box(3, y - 7, 22, 14, WHITE, 7, 1) + txt(14, y + 3, s, 8);
    let body = '';
    body += lab(20, 'A') + `<path d="${path(p.a, 20, 12)}" fill="none" stroke="${GREY}" stroke-width="2"/>`;
    body += lab(52, 'B') + `<path d="${path(p.start, 52, 12)}" fill="none" stroke="${x.c}" stroke-width="2.4">${anim('d', [
        [
            t0,
            path(p.start, 52, 12)
        ],
        [
            t1,
            path(mid, 52, 12)
        ],
        [
            t2,
            path(p.target, 52, 12)
        ]
    ], T)}</path>`;
    body += lab(92, 'A+B') + `<path d="${path(p.a, 92, 20, p.target)}" fill="none" stroke="${INK}" stroke-width="1.4" stroke-dasharray="3 2" opacity=".5"/>`;
    body += `<path d="${path(p.a, 92, 20, p.start)}" fill="none" stroke="${INK}" stroke-width="2.2">${anim('d', [
        [
            t0,
            path(p.a, 92, 20, p.start)
        ],
        [
            t1,
            path(p.a, 92, 20, mid)
        ],
        [
            t2,
            path(p.a, 92, 20, p.target)
        ]
    ], T)}</path>`;
    body += `<line x1="28" y1="72" x2="156" y2="72" stroke="${INK}" opacity=".2"/>` + sparkle(140, 92, t2 + 0.1, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const growSim = (p, x)=>{
    const T = 8.5;
    const sets = x.sol.filter((a)=>a.type === 'set');
    const ts = times(Math.max(1, sets.length), 0.9, 2.6, 1.0);
    const t1 = (ts[ts.length - 1] ?? 1) + 0.6, t2 = t1 + 2.6;
    let body = '';
    p.knobs.slice(0, 3).forEach((k, i)=>{
        const y = 26 + i * 30;
        const n = k.levels.length;
        const kx = (v)=>104 + v / Math.max(1, n - 1) * 46;
        const to = sets.find((s)=>s.i === i)?.v ?? k.ideal;
        const tt = ts[sets.findIndex((s)=>s.i === i)] ?? 1;
        const name = short(k.name.replace(/\b[Tt]emperature\b/, (m)=>k.name.length > 12 ? 'temp.' : m).replace(/^temp\./, 'Temp.'), 50 / 6.5);
        const lsz = Math.min(...k.levels.map((l)=>fit(l, 50, 7.5, 5.8)));
        body += txt(127, y - 8, name, fit(name, 50, 8, 6.5)) + `<line x1="104" y1="${y}" x2="150" y2="${y}"${ink(2.4)}/>`;
        for(let j = 0; j < n; j++)body += `<circle cx="${kx(j)}" cy="${y}" r="1.4" fill="${j === k.ideal ? LEAF_DARK : INK}"/>`;
        body += walk([
            [
                0,
                kx(p.start[i]),
                y
            ],
            [
                tt,
                kx(p.start[i]),
                y
            ],
            [
                tt + 0.6,
                kx(to),
                y
            ]
        ], T, `<circle r="4.6" fill="${WHITE}" stroke="${x.c}" stroke-width="2.2"/>`);
        body += ticker(127, y + 13, [
            [
                0,
                short(k.levels[p.start[i]], 50 / lsz)
            ],
            [
                tt + 0.6,
                short(k.levels[to], 50 / lsz)
            ]
        ], T, {
            'font-size': lsz,
            'text-anchor': 'middle',
            fill: INK,
            'font-weight': 700
        });
    });
    if (p.thing === 'bacteria') {
        body += `<ellipse cx="50" cy="66" rx="42" ry="40" fill="#f6f0e6"${ink(2)}/><ellipse cx="50" cy="66" rx="36" ry="34" fill="#fbf6d8" stroke="${INK}" stroke-width=".8" opacity=".9"/>`;
        for(let i = 0; i < 34; i++){
            const a = x.rnd() * Math.PI * 2, r = Math.sqrt(x.rnd()) * 30;
            const t = i < 3 ? 0 : t1 + i / 34 * (t2 - t1);
            body += pop(50 + Math.cos(a) * r, 66 + Math.sin(a) * r * 0.95, t, T, `<ellipse rx="3.2" ry="1.8" transform="rotate(${Math.round(x.rnd() * 180)})" fill="${x.c}"${ink(0.6)}/>`);
        }
    } else if (p.thing === 'dough') {
        body += `<path d="M10 70 L90 70 L82 104 L18 104 Z" fill="${WOOD}"${ink(2)}/>`;
        body += `<g transform="translate(50 72)"><g>${tf('scale', [
            [
                0,
                '1 0.5'
            ],
            [
                t1,
                '1 0.5'
            ],
            [
                t2,
                '1.05 1.5'
            ]
        ], T)}<path d="M-38 0 Q-40 -20 -20 -24 Q0 -34 20 -24 Q40 -20 38 0 Z" fill="${SAND}"${ink(1.8)}/></g></g>`;
        body += `<rect x="6" y="68" width="88" height="6" rx="3" fill="${WOOD}"${ink(1.6)}/>`;
    } else {
        body += `<path d="M18 92 L82 92 L76 112 L24 112 Z" fill="${RED}"${ink(1.8)}/><rect x="14" y="86" width="72" height="8" rx="2" fill="${RED}"${ink(1.6)}/>`;
        body += `<path d="M50 86 C50 70 46 58 52 34" fill="none" stroke="${LEAF_DARK}" stroke-width="3"${draw(60, t1, t2, T)}</path>`;
        body += pop(43, 62, t1 + 1.0, T, `<path d="M0 0 Q-12 -6 -16 2 Q-6 6 0 0 Z" fill="${LEAF}"${ink(1.2)}/>`);
        body += pop(56, 50, t1 + 1.6, T, `<path d="M0 0 Q12 -6 16 2 Q6 6 0 0 Z" fill="${LEAF}"${ink(1.2)}/>`);
        body += pop(52, 34, t2, T, `<circle r="5" fill="${LEAF}"${ink(1.2)}/>`);
    }
    body += sparkle(50, 30, t2, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const SOURCE = {
    sun: {
        icon: '☀️',
        co2: false
    },
    wind: {
        icon: '🌬️',
        co2: false
    },
    hydro: {
        icon: '💧',
        co2: false
    },
    coal: {
        icon: '🏭',
        co2: true
    },
    gas: {
        icon: '🔥',
        co2: true
    },
    nuclear: {
        icon: '⚛️',
        co2: false
    }
};
const energyFlow = (p, x)=>{
    const T = 8;
    const on = x.sol.filter((a)=>a.type === 'toggle').map((a)=>a.i);
    const ts = times(on.length, 1.0, 4.0, 0.9);
    const n = Math.min(6, p.sources.length);
    const sw = 100 / n;
    let body = '';
    const total = (t)=>on.reduce((s, i, k)=>s + (ts[k] <= t ? p.sources[i].out : 0), 0);
    p.sources.slice(0, n).forEach((s, i)=>{
        const cx = 8 + sw * (i + 0.5);
        const k = on.indexOf(i);
        const info = SOURCE[s.type] ?? {
            icon: '⚡',
            co2: false
        };
        const t = k >= 0 ? ts[k] : T + 1;
        body += `<rect x="${cx - sw / 2 + 2}" y="20" width="${sw - 4}" height="32" rx="5" fill="${WHITE}"${ink(1.3)}>${k >= 0 ? swap('fill', [
            [
                0,
                WHITE
            ],
            [
                t,
                x.tint
            ]
        ], T) : ''}</rect>`;
        body += `<text x="${cx}" y="42" font-size="${Math.min(15, sw * 0.6)}" text-anchor="middle"${k >= 0 ? '' : ' opacity=".45"'}>${info.icon}</text>`;
        body += txt(cx, 62, `${s.out}`, 8, {
            fill: k >= 0 ? INK : GREY
        });
        if (info.co2) body += `<g opacity=".5">${txt(cx, 15, 'CO₂', 6.5, {
            fill: GREY
        })}</g>`;
        if (k >= 0) {
            body += `<path d="M${cx} 66 L${cx} 80 L112 80" fill="none" stroke="${INK}" stroke-width="1" opacity=".3"/>`;
            for(let d = 0; d < 3; d++)body += `<circle r="2" fill="${YELLOW}"${ink(0.6)} opacity="0">${anim('opacity', [
                [
                    0,
                    0
                ],
                [
                    t,
                    0
                ],
                [
                    t + 0.1,
                    1
                ]
            ], T, 'linear')}<animateMotion dur="1.4s" begin="${-d * 0.47}s" repeatCount="indefinite" path="M${cx} 66 L${cx} 80 L112 80"/></circle>`;
        }
    });
    body += `<text x="128" y="92" font-size="20" text-anchor="middle">🏘️</text>`;
    const H = 70;
    const fillH = (v)=>Math.min(v, p.demand) / p.demand * H;
    const marks = [
        0,
        ...ts.map((t)=>t + 0.3)
    ];
    const hk = marks.map((t)=>[
            t,
            fillH(total(t))
        ]);
    const yk = marks.map((t)=>[
            t,
            96 - fillH(total(t))
        ]);
    body += `<rect x="144" y="26" width="10" height="${H}" rx="3" fill="${WHITE}"${ink(1.3)}/><rect x="144" y="96" width="10" height="0" rx="3" fill="${LEAF}">${anim('height', hk, T, 'out')}${anim('y', yk, T, 'out')}</rect>`;
    body += ticker(149, 110, marks.map((t)=>[
            t,
            `${total(t)}/${p.demand}`
        ]), T, {
        'font-size': 8,
        'text-anchor': 'middle',
        fill: INK,
        'font-weight': 800
    });
    const doneT = (ts[ts.length - 1] ?? 1) + 0.5;
    body += `<g>${show(doneT, T)}${box(4, 96, 60, 16, YELLOW, 8, 1.1)}${txt(34, 107.5, `CO₂ ≤ ${p.maxCo2}`, 9)}</g>` + sparkle(149, 30, doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const foodWeb = (p, x)=>{
    const T = 8.5;
    const links = x.sol.filter((a)=>a.type === 'link').map((a)=>[
            a.from,
            a.to
        ]);
    const ts = times(links.length, 0.9, 5.4, 0.85);
    const P = (n)=>[
            16 + n.x * 128,
            14 + n.y * 88
        ];
    let body = '';
    links.forEach(([a, b], k)=>{
        const [x1, y1] = P(p.nodes[a]), [x2, y2] = P(p.nodes[b]);
        const d = Math.hypot(x2 - x1, y2 - y1) || 1;
        const ux = (x2 - x1) / d, uy = (y2 - y1) / d;
        const sx = x1 + ux * 11, sy = y1 + uy * 11, ex = x2 - ux * 12, ey = y2 - uy * 12;
        const len = Math.hypot(ex - sx, ey - sy);
        body += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${x.c}" stroke-width="2.2"${draw(len, ts[k], ts[k] + 0.45, T)}</line>`;
        const ang = Math.atan2(uy, ux) * 180 / Math.PI;
        body += `<g transform="translate(${ex} ${ey}) rotate(${ang})"><path d="M0 0 L-7 -4 L-7 4 Z" fill="${x.c}" opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                ts[k] + 0.45,
                0
            ],
            [
                ts[k] + 0.5,
                1
            ]
        ], T, 'linear')}</path></g>`;
        body += `<circle r="2" fill="${YELLOW}"${ink(0.5)} opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                ts[k] + 0.5,
                0
            ],
            [
                ts[k] + 0.55,
                1
            ]
        ], T, 'linear')}<animateMotion dur="1.2s" repeatCount="indefinite" path="M${sx} ${sy} L${ex} ${ey}"/></circle>`;
    });
    p.nodes.forEach((n)=>{
        const [cx, cy] = P(n);
        body += `<circle cx="${cx}" cy="${cy}" r="11" fill="${WHITE}"${ink(1.4)}/><text x="${cx}" y="${cy + 5}" font-size="13" text-anchor="middle">${n.icon}</text>`;
    });
    body += `<text x="152" y="112" font-size="11" text-anchor="end">☀️</text>`;
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const DIAGRAM = {
    heart: `<path d="M80 104 C40 80 22 58 30 36 C36 20 56 16 68 30 L80 40 L92 30 C104 16 124 20 130 36 C138 58 120 80 80 104 Z" fill="#f0a49a"${ink(2)}/><path d="M80 40 L80 100 M38 54 Q80 64 124 54" fill="none"${ink(1.6)}/><path d="M66 22 Q64 8 72 4 M92 22 Q96 8 106 8" fill="none" stroke="${GLASS}" stroke-width="4"/>`,
    'earth-layers': `<circle cx="80" cy="60" r="50" fill="${SAND}"${ink(2)}/><circle cx="80" cy="60" r="45" fill="${ORANGE}"${ink(1)}/><circle cx="80" cy="60" r="28" fill="${RED}"${ink(1)}/><circle cx="80" cy="60" r="13" fill="${YELLOW}"${ink(1)}/><path d="M80 60 L80 10 A50 50 0 0 1 130 60 Z" fill="${LEAF}" opacity=".25"/>`,
    'plant-cell': `<rect x="12" y="14" width="136" height="92" rx="10" fill="${LEAF}"${ink(2.4)}/><rect x="18" y="20" width="124" height="80" rx="7" fill="#e9f5d8"${ink(1)}/><ellipse cx="100" cy="66" rx="30" ry="22" fill="${SKY}" opacity=".8"${ink(1)}/><circle cx="52" cy="48" r="13" fill="${PURPLE}"${ink(1.4)}/><circle cx="52" cy="48" r="4" fill="${INK}" opacity=".5"/>${[
        [
            40,
            86
        ],
        [
            80,
            92
        ],
        [
            62,
            80
        ],
        [
            124,
            34
        ]
    ].map(([a, b])=>`<ellipse cx="${a}" cy="${b}" rx="7" ry="4" fill="${LEAF_DARK}"${ink(0.8)}/>`).join('')}`,
    flower: `<path d="M80 50 C80 70 78 88 80 104" fill="none" stroke="${LEAF_DARK}" stroke-width="3.5"/><path d="M80 84 Q100 70 112 80 Q100 92 80 84 Z" fill="${LEAF}"${ink(1.4)}/>${[
        0,
        72,
        144,
        216,
        288
    ].map((a)=>`<ellipse cx="80" cy="22" rx="8" ry="14" fill="${PINK}"${ink(1.4)} transform="rotate(${a} 80 34)"/>`).join('')}<circle cx="80" cy="34" r="7" fill="${YELLOW}"${ink(1.4)}/><path d="M80 104 L70 116 M80 104 L82 118 M80 104 L92 114" fill="none" stroke="${WOOD}" stroke-width="2"/><line x1="40" y1="104" x2="120" y2="104" stroke="${WOOD}" stroke-width="2"/>`
};
const labelDrag = (p, x)=>{
    const T = 8.5;
    const places = x.sol.filter((a)=>a.type === 'place');
    const ts = times(places.length, 1.0, 5.2, 1.0);
    let body = `<g transform="translate(0 0)">${DIAGRAM[p.diagram] ?? `<text x="80" y="70" font-size="40" text-anchor="middle">${esc(x.skill.icon)}</text>`}</g>`;
    const tags = places.map((a)=>{
        const s = p.spots[a.spot];
        if (!s) return null;
        const sx = 8 + s.x * 144, sy = 6 + s.y * 108;
        return {
            s,
            sx,
            sy,
            w: Math.min(66, Math.max(24, textWidth(s.name) * 8.5 + 10))
        };
    });
    const live = tags.filter((t)=>!!t);
    for (const t of live){
        for (const o of live){
            if (o === t || Math.abs(o.sy - t.sy) >= 8) continue;
            const room = Math.abs(o.sx - t.sx) * 2 - 3;
            if (room < t.w + o.w) t.w = Math.max(30, Math.min(t.w, room / 2));
        }
    }
    const put = [];
    const over = (a)=>put.find((b)=>Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 1 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 1);
    tags.forEach((t, k)=>{
        if (!t) return;
        const { s, sx, sy, w } = t;
        const f = fitWrap(s.name, w - 7, 19, 8.5, 6.2, 2);
        const h = f.lines.length > 1 ? 19 : 13;
        const lx = Math.max(w / 2 + 2, Math.min(158 - w / 2, sx));
        let ly = Math.max(h / 2 + 2, sy - 4 - h / 2);
        for(let tries = 0, hit = over({
            x: lx,
            y: ly,
            w,
            h
        }); hit && tries < 4; tries++, hit = over({
            x: lx,
            y: ly,
            w,
            h
        })){
            const below = hit.y + (hit.h + h) / 2 + 1;
            ly = below + h / 2 <= 118 ? below : hit.y - (hit.h + h) / 2 - 1;
        }
        put.push({
            x: lx,
            y: ly,
            w,
            h
        });
        if (Math.abs(ly - (sy - 4 - h / 2)) > 2) {
            const ey = ly > sy ? ly - h / 2 : ly + h / 2;
            body += `<line x1="${sx}" y1="${sy}" x2="${lx}" y2="${ey}" stroke="${INK}" stroke-width="1" opacity="0">${anim('opacity', [
                [
                    0,
                    0
                ],
                [
                    ts[k] + 0.5,
                    0
                ],
                [
                    ts[k] + 0.55,
                    0.7
                ]
            ], T, 'linear')}</line>`;
        }
        body += `<circle cx="${sx}" cy="${sy}" r="2.6" fill="${INK}" opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                ts[k] + 0.5,
                0
            ],
            [
                ts[k] + 0.55,
                1
            ]
        ], T, 'linear')}</circle>`;
        body += walk([
            [
                0,
                80,
                140
            ],
            [
                ts[k],
                80,
                140
            ],
            [
                ts[k] + 0.55,
                lx,
                ly
            ]
        ], T, `${box(-w / 2, -h / 2, w, h, YELLOW, 6.5, 1.2)}${textLines(0, 0, f.lines, f.size)}`, 'out');
    });
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const ORGAN_SHAPE = {
    brain: (c)=>`<ellipse cx="80" cy="16" rx="10" ry="7" fill="${c}"${ink(1.2)}/><path d="M74 14 Q80 10 86 14 M75 18 Q80 15 85 18" fill="none"${ink(0.7)}/>`,
    lungs: (c)=>`<path d="M76 36 Q64 34 64 54 Q66 60 76 58 Z M84 36 Q96 34 96 54 Q94 60 84 58 Z" fill="${c}"${ink(1.2)}/>`,
    heart: (c)=>`<path d="M85 46 Q80 42 82 50 Q84 54 88 56 Q94 52 93 47 Q91 42 88 45 Z" fill="${c}"${ink(1.2)}/>`,
    liver: (c)=>`<path d="M64 60 Q78 56 82 62 Q78 68 66 68 Z" fill="${c}"${ink(1.2)}/>`,
    stomach: (c)=>`<path d="M86 60 Q96 58 96 66 Q94 74 86 70 Q90 66 86 60 Z" fill="${c}"${ink(1.2)}/>`,
    'small-intestine': (c)=>`<path d="M72 74 Q80 70 88 74 Q92 80 84 82 Q76 84 74 80 Q80 78 82 79" fill="${c}"${ink(1.2)}/>`,
    'large-intestine': (c)=>`<path d="M66 72 L66 86 L94 86 L94 72" fill="none" stroke="${c}" stroke-width="4"/>`
};
const ORGAN_AT = {
    brain: [
        80,
        16,
        '大脑'
    ],
    lungs: [
        72,
        46,
        '肺'
    ],
    heart: [
        88,
        49,
        '心脏'
    ],
    liver: [
        72,
        63,
        '肝脏'
    ],
    stomach: [
        90,
        65,
        '胃'
    ],
    'small-intestine': [
        82,
        78,
        '小肠'
    ],
    'large-intestine': [
        66,
        80,
        '大肠'
    ]
};
const ORGAN_EN = {
    brain: 'brain',
    lungs: 'lungs',
    heart: 'heart',
    liver: 'liver',
    stomach: 'stomach',
    'small-intestine': 'small int.',
    'large-intestine': 'large int.'
};
const anatomyTap = (p, x)=>{
    const T = 8;
    const ts = times(p.path.length, 1.0, 4.8, 1.2);
    let body = `<circle cx="80" cy="16" r="13" fill="${SAND}"${ink(1.8)}/><path d="M60 30 Q80 24 100 30 L102 94 Q80 100 58 94 Z" fill="${SAND}"${ink(1.8)}/><path d="M60 32 L46 70 M100 32 L114 70" fill="none" stroke="${SAND}" stroke-width="7"/><path d="M60 32 L46 70 M100 32 L114 70" fill="none"${ink(1.2)} opacity=".4"/>`;
    for (const [k, shape] of Object.entries(ORGAN_SHAPE)){
        const i = p.path.indexOf(k);
        const dim = '#d9b8a8';
        body += i < 0 ? shape(dim) : `<g>${shape(dim)}<g opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                ts[i],
                0
            ],
            [
                ts[i] + 0.2,
                1
            ]
        ], T, 'linear')}${shape(x.c)}</g></g>`;
    }
    p.path.forEach((k, i)=>{
        const [ox, oy, nm] = ORGAN_AT[k] ?? [
            80,
            60,
            k
        ];
        const left = ox < 80;
        const lx = left ? 28 : 132;
        const label = x.lang === 'zh' ? nm : ORGAN_EN[k] ?? k;
        body += `<circle cx="${ox}" cy="${oy}" r="4" fill="none" stroke="${x.c}" stroke-width="2" opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                ts[i],
                0
            ],
            [
                ts[i] + 0.05,
                1
            ],
            [
                ts[i] + 0.6,
                0
            ]
        ], T, 'linear')}${anim('r', [
            [
                0,
                4
            ],
            [
                ts[i],
                4
            ],
            [
                ts[i] + 0.6,
                16
            ]
        ], T, 'out')}</circle>`;
        body += `<g>${show(ts[i] + 0.15, T)}<line x1="${ox}" y1="${oy}" x2="${lx + (left ? 14 : -14)}" y2="${22 + i * 22}"${ink(1)}/>${box(lx - 20, 15 + i * 22, 40, 14, YELLOW, 7, 1.1)}${txt(lx, 25 + i * 22, `${i + 1} ${label}`, fit(`${i + 1} ${label}`, 36, 8.5))}</g>`;
    });
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const weatherDraw = (p, x)=>{
    const T = 8;
    const cs = 28, ox = 10, oy = 18;
    const C = (c)=>[
            ox + cs * (c[0] + 0.5),
            oy + cs * (c[1] + 0.5)
        ];
    const pos = {
        H: [
            ...p.start.H
        ],
        L: [
            ...p.start.L
        ]
    };
    const kf = {
        H: [
            [
                0,
                ...C(pos.H)
            ]
        ],
        L: [
            [
                0,
                ...C(pos.L)
            ]
        ]
    };
    const places = x.sol.filter((a)=>a.type === 'place');
    const ts = times(places.length, 1.0, 3.2, 0.7);
    places.forEach((a, k)=>{
        const tok = a.token;
        const from = C(pos[tok]);
        pos[tok] = [
            a.x,
            a.y
        ];
        kf[tok].push([
            ts[k],
            ...from
        ], [
            ts[k] + 0.6,
            ...C(pos[tok])
        ]);
    });
    const doneT = (ts[ts.length - 1] ?? 1) + 0.8;
    let body = '';
    for(let i = 0; i < 5; i++)for(let j = 0; j < 3; j++)body += `<rect x="${ox + i * cs}" y="${oy + j * cs}" width="${cs}" height="${cs}" fill="${(i + j) % 2 ? '#dcebc9' : '#e6f1d6'}" stroke="${INK}" stroke-width=".4" opacity=".9"/>`;
    body += `<rect x="${ox}" y="${oy}" width="${cs * 5}" height="${cs * 3}" fill="none"${ink(1.6)}/>`;
    const [tx, ty] = C([
        2,
        1
    ]);
    body += `<text x="${tx}" y="${ty + 6}" font-size="16" text-anchor="middle">🏘️</text>`;
    body += walk(kf.H, T, `<circle r="10" fill="${SKY}"${ink(1.6)}/>${txt(0, 4.5, 'H', 12, {
        fill: GLASS
    })}`);
    body += walk(kf.L, T, `<circle r="10" fill="${STONE}"${ink(1.6)}/>${txt(0, 4.5, 'L', 12, {
        fill: RED
    })}`);
    const result = p.goal === 'rain' ? '🌧️' : p.goal === 'clear' ? '☀️' : '';
    if (result) body += pop(tx + 18, ty - 14, doneT, T, `<text y="6" font-size="16" text-anchor="middle">${result}</text>`);
    else {
        const dir = p.goal === 'westerly' ? 1 : -1;
        for(let r = 0; r < 3; r++){
            const y = oy + cs * (r + 0.5) + 8;
            const x0 = dir > 0 ? ox + 6 : ox + cs * 5 - 6;
            body += `<g opacity="0">${anim('opacity', [
                [
                    0,
                    0
                ],
                [
                    doneT,
                    0
                ],
                [
                    doneT + 0.2,
                    0.8
                ]
            ], T, 'linear')}<g>${tf('translate', [
                [
                    0,
                    '0 0'
                ],
                [
                    T,
                    `${dir * 40} 0`
                ]
            ], T, 'linear')}<path d="M${x0} ${y} l${dir * 22} 0 m${-dir * 5} -4 l${dir * 5} 4 l${-dir * 5} 4" fill="none" stroke="${GLASS}" stroke-width="2"/></g></g>`;
        }
    }
    const lab = p.goal === 'rain' ? zh(x, '下雨', 'Rain') : p.goal === 'clear' ? zh(x, '晴天', 'Clear') : p.goal === 'westerly' ? zh(x, '西风 →', 'West wind →') : zh(x, '← 东风', '← East wind');
    body += `<g>${show(doneT, T)}${box(46, 2, 68, 14, YELLOW, 7, 1.1)}${txt(80, 12.5, lab, 9)}</g>` + sparkle(tx, ty, doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
const mixer = (p, x)=>{
    const T = 8;
    const INKS = [
        '#00aeef',
        '#ec008c',
        '#fff200'
    ];
    const mix = (n, max)=>{
        let r = 1, g = 1, b = 1;
        const K = [
            [
                0,
                0.68,
                0.94
            ],
            [
                0.93,
                0,
                0.55
            ],
            [
                1,
                0.95,
                0
            ]
        ];
        n.forEach((d, i)=>{
            const t = Math.min(1, d / max) * 0.9;
            r *= 1 - t * (1 - K[i][0]);
            g *= 1 - t * (1 - K[i][1]);
            b *= 1 - t * (1 - K[i][2]);
        });
        return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
    };
    let body = `<path d="M34 40 L34 104 Q34 110 40 110 L96 110 Q102 110 102 104 L102 40" fill="none"${ink(2.2)}/>`;
    const drops = [];
    const colorKeys = [];
    if (p.mode === 'color') {
        const tgt = p.target ?? [
            1,
            0,
            1
        ];
        const max = p.max ?? 2;
        const n = [
            0,
            0,
            0
        ];
        colorKeys.push([
            0,
            mix(n, max)
        ]);
        let t = 1.0;
        tgt.forEach((c, i)=>{
            for(let k = 0; k < c; k++){
                drops.push({
                    t,
                    color: INKS[i],
                    x: 52 + i * 16
                });
                n[i]++;
                colorKeys.push([
                    t + 0.45,
                    mix(n, max)
                ]);
                t += 0.8;
            }
        });
        INKS.forEach((c, i)=>body += `<path d="M${46 + i * 16} 6 L${58 + i * 16} 6 L${56 + i * 16} 22 L${48 + i * 16} 22 Z" fill="${c}"${ink(1.2)}/>`);
        body += `<g transform="translate(132 50)">${box(-16, -16, 32, 32, mix(tgt, max), 6, 1.6)}${txt(0, 28, zh(x, '目标', 'goal'), 8)}</g>`;
    } else {
        const acid = p.acid ?? 4;
        const IND = [
            '#e23c32',
            '#f08237',
            '#fac846',
            '#78c35a',
            '#4696c8'
        ];
        const col = (left)=>IND[Math.max(0, Math.min(4, Math.round(3 - left * 0.9)))];
        colorKeys.push([
            0,
            col(acid)
        ]);
        const step = Math.min(0.6, 4 / acid);
        for(let k = 1; k <= acid; k++){
            const t = 1.0 + (k - 1) * step;
            drops.push({
                t,
                color: SKY,
                x: 68
            });
            colorKeys.push([
                t + 0.4,
                col(acid - k)
            ]);
        }
        body += `<path d="M62 4 L74 4 L72 22 L64 22 Z" fill="${SKY}"${ink(1.2)}/>`;
        body += `<g transform="translate(132 46)">${IND.map((c, i)=>`<rect x="-6" y="${-26 + i * 11}" width="12" height="11" fill="${c}"${ink(0.6)}/>`).join('')}${txt(0, 40, 'pH 7', 9)}</g>`;
        body += ticker(132, 112, drops.map((d, i)=>[
                d.t + 0.4,
                `${i + 1}`
            ]), T, {
            'font-size': 9,
            'text-anchor': 'middle',
            fill: INK,
            'font-weight': 800
        });
    }
    body += `<path d="M36 60 L100 60 L100 104 Q100 108 96 108 L40 108 Q36 108 36 104 Z" fill="${colorKeys[0][1]}" stroke="none">${anim('fill', colorKeys, T, 'linear')}</path>`;
    body += `<path d="M36 60 Q52 56 68 60 Q84 64 100 60" fill="none" stroke="${WHITE}" stroke-width="1.4" opacity=".7"/>`;
    drops.forEach((d)=>body += `<path d="M0 -4 Q3 0 0 3 Q-3 0 0 -4 Z" fill="${d.color}"${ink(0.6)} opacity="0">${anim('opacity', [
            [
                0,
                0
            ],
            [
                d.t,
                0
            ],
            [
                d.t + 0.02,
                1
            ],
            [
                d.t + 0.42,
                1
            ],
            [
                d.t + 0.45,
                0
            ]
        ], T, 'linear')}<animateTransform attributeName="transform" type="translate" dur="${T}s" repeatCount="indefinite" keyTimes="0;${(d.t / T).toFixed(3)};${((d.t + 0.42) / T).toFixed(3)};1" values="${d.x} 24;${d.x} 24;${d.x} 62;${d.x} 62"/></path>`);
    const doneT = (drops[drops.length - 1]?.t ?? 1) + 0.6;
    body += sparkle(68, 80, doneT, T);
    return {
        body,
        T,
        poster: T - 0.9
    };
};
export const MOTIFS_SCI = {
    'atom-balance': atomBalance,
    'element-merge': elementMerge,
    'dna-pair': dnaPair,
    circuit,
    launch,
    'lever-pulley': leverPulley,
    'orbit-sim': orbitSim,
    'wave-tune': waveTune,
    'grow-sim': growSim,
    'energy-flow': energyFlow,
    'food-web': foodWeb,
    'label-drag': labelDrag,
    'anatomy-tap': anatomyTap,
    'weather-draw': weatherDraw,
    mixer
};
