import { compose, rotationZ, translation } from '../../core/mat4.js';
import { PATTERN } from '../../gen/mesh.js';
import { FENCE } from '../../style/edges.js';
import { PALETTE } from '../../style/palette.js';
import { lump, mixColor, tube } from './kit.js';
const FLAT = [
    0,
    1,
    0
];
const FLAT4 = {
    normals: [
        FLAT,
        FLAT,
        FLAT,
        FLAT
    ]
};
export function beam(b, x0, y0, x1, y1, zc, w, h, caps = {}) {
    const za = zc - w / 2, zb = zc + w / 2;
    const o = caps.flat ? FLAT4 : undefined;
    b.quad([
        x0,
        y0 + h,
        zb
    ], [
        x1,
        y1 + h,
        zb
    ], [
        x1,
        y1 + h,
        za
    ], [
        x0,
        y0 + h,
        za
    ], o);
    b.quad([
        x0,
        y0,
        zb
    ], [
        x1,
        y1,
        zb
    ], [
        x1,
        y1 + h,
        zb
    ], [
        x0,
        y0 + h,
        zb
    ], o);
    b.quad([
        x1,
        y1,
        za
    ], [
        x0,
        y0,
        za
    ], [
        x0,
        y0 + h,
        za
    ], [
        x1,
        y1 + h,
        za
    ], o);
    if (caps.start) b.quad([
        x0,
        y0,
        za
    ], [
        x0,
        y0,
        zb
    ], [
        x0,
        y0 + h,
        zb
    ], [
        x0,
        y0 + h,
        za
    ], o);
    if (caps.end) b.quad([
        x1,
        y1,
        zb
    ], [
        x1,
        y1,
        za
    ], [
        x1,
        y1 + h,
        za
    ], [
        x1,
        y1 + h,
        zb
    ], o);
}
function picket(b, x, y, w, t, h, tip) {
    const xa = x - w / 2, xb = x + w / 2, za = -t / 2, zb = t / 2, yh = y + h - tip, yt = y + h;
    const five = {
        normals: [
            FLAT,
            FLAT,
            FLAT,
            FLAT,
            FLAT
        ]
    };
    b.polygon([
        [
            xa,
            y,
            zb
        ],
        [
            xb,
            y,
            zb
        ],
        [
            xb,
            yh,
            zb
        ],
        [
            x,
            yt,
            zb
        ],
        [
            xa,
            yh,
            zb
        ]
    ], five);
    b.polygon([
        [
            xb,
            y,
            za
        ],
        [
            xa,
            y,
            za
        ],
        [
            xa,
            yh,
            za
        ],
        [
            x,
            yt,
            za
        ],
        [
            xb,
            yh,
            za
        ]
    ], five);
    b.quad([
        xb,
        y,
        zb
    ], [
        xb,
        y,
        za
    ], [
        xb,
        yh,
        za
    ], [
        xb,
        yh,
        zb
    ], FLAT4);
    b.quad([
        xa,
        y,
        za
    ], [
        xa,
        y,
        zb
    ], [
        xa,
        yh,
        zb
    ], [
        xa,
        yh,
        za
    ], FLAT4);
    b.quad([
        xb,
        yh,
        zb
    ], [
        xb,
        yh,
        za
    ], [
        x,
        yt,
        za
    ], [
        x,
        yt,
        zb
    ], FLAT4);
    b.quad([
        xa,
        yh,
        za
    ], [
        xa,
        yh,
        zb
    ], [
        x,
        yt,
        zb
    ], [
        x,
        yt,
        za
    ], FLAT4);
}
function bar(b, x, y0, y1, w) {
    const s = w / 2;
    b.quad([
        x - s,
        y0,
        s
    ], [
        x + s,
        y0,
        s
    ], [
        x + s,
        y1,
        s
    ], [
        x - s,
        y1,
        s
    ], FLAT4);
    b.quad([
        x + s,
        y0,
        -s
    ], [
        x - s,
        y0,
        -s
    ], [
        x - s,
        y1,
        -s
    ], [
        x + s,
        y1,
        -s
    ], FLAT4);
    b.quad([
        x + s,
        y0,
        s
    ], [
        x + s,
        y0,
        -s
    ], [
        x + s,
        y1,
        -s
    ], [
        x + s,
        y1,
        s
    ], FLAT4);
    b.quad([
        x - s,
        y0,
        -s
    ], [
        x - s,
        y0,
        s
    ], [
        x - s,
        y1,
        s
    ], [
        x - s,
        y1,
        -s
    ], FLAT4);
}
const IRON = ()=>mixColor(PALETTE.metal, PALETTE.stoneShade, FENCE.ironLight);
const ROPE = ()=>mixColor(PALETTE.sand, PALETTE.wood, 0.45);
const ROPE_POST = ()=>mixColor(PALETTE.wood, PALETTE.trunk, 0.45);
export function drawPost(b, style, x, y, o) {
    const k = o.scale ?? 1;
    const tall = o.tall ?? 0;
    if (style === 'picket-fence') {
        const lean = o.r('lean?') < FENCE.leanChance ? (o.r('lean') - 0.5) * 2 * FENCE.lean : 0;
        const s = FENCE.post / 2, h = (FENCE.postHeight + tall) * k, tip = FENCE.post * 0.65;
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none
        }, ()=>b.at(compose(translation(x, y, 0), rotationZ(lean)), ()=>{
                const c = [
                    [
                        -s,
                        0,
                        s
                    ],
                    [
                        s,
                        0,
                        s
                    ],
                    [
                        s,
                        0,
                        -s
                    ],
                    [
                        -s,
                        0,
                        -s
                    ]
                ];
                for(let i = 0; i < 4; i++){
                    const p = c[i], q = c[(i + 1) % 4];
                    b.quad(p, q, [
                        q[0],
                        h,
                        q[2]
                    ], [
                        p[0],
                        h,
                        p[2]
                    ], FLAT4);
                    b.tri([
                        p[0],
                        h,
                        p[2]
                    ], [
                        q[0],
                        h,
                        q[2]
                    ], [
                        0,
                        h + tip,
                        0
                    ], {
                        normals: [
                            FLAT,
                            FLAT,
                            FLAT
                        ]
                    });
                }
            }));
    } else if (style === 'rope-fence') {
        const h = (FENCE.postHeight + tall) * k;
        const lean = (o.r('lean') - 0.5) * 0.06;
        b.with({
            color: ROPE_POST(),
            pattern: PATTERN.bark
        }, ()=>b.at(compose(translation(x, y, 0), rotationZ(lean)), ()=>b.lathe([
                    [
                        0.055,
                        0
                    ],
                    [
                        0.047,
                        h - 0.07
                    ],
                    [
                        0.06,
                        h - 0.055
                    ],
                    [
                        0.06,
                        h - 0.02
                    ],
                    [
                        0.03,
                        h
                    ],
                    [
                        0,
                        h
                    ]
                ], {
                    segments: 6
                })));
    } else if (style === 'iron-railing') {
        const h = (FENCE.postHeight + tall) * k;
        b.with({
            color: IRON(),
            pattern: PATTERN.none
        }, ()=>{
            bar(b, x, y, y + h, FENCE.ironPost);
            lump(b, x, y + h + 0.018, 0, 0.026, 0.026, 0.026, {
                seg: 6,
                rings: 3,
                normal: FLAT
            });
        });
    } else {
        const h = (FENCE.postHeight - 0.02 + tall) * k;
        b.with({
            color: o.stone ?? PALETTE.stone,
            pattern: PATTERN.none
        }, ()=>{
            b.boxAt([
                x,
                y,
                0
            ], [
                0.17,
                h,
                0.17
            ], {
                skip: [
                    'bottom',
                    'top'
                ]
            });
            b.boxAt([
                x,
                y + h,
                0
            ], [
                0.21,
                0.04,
                0.21
            ]);
            if (tall > 0) lump(b, x, y + h + 0.04 + 0.05, 0, 0.065, 0.06, 0.065, {
                seg: 6,
                rings: 4
            });
        });
    }
}
export function drawSpan(b, style, o) {
    const L = o.length;
    if (L <= 0.001) return;
    const rise = o.rise ?? 0;
    const k = o.scale ?? 1;
    const posts = [
        ...o.posts ?? []
    ].sort((p, q)=>p - q);
    const keepClear = [
        ...posts,
        ...o.clear ?? []
    ];
    const yAt = (x)=>rise * x / L;
    const phase = o.phase ?? 0;
    const H = FENCE.height * k;
    const postHalf = style === 'picket-fence' ? FENCE.post / 2 : style === 'iron-railing' ? FENCE.ironPost / 2 : style === 'rope-fence' ? 0.055 : 0.085;
    const repeat = (perCell, margin, each)=>{
        const pitch = 1 / perCell;
        const first = Math.ceil((phase + margin) / pitch - 0.5);
        for(let i = first;; i++){
            const x = (i + 0.5) * pitch - phase;
            if (x > L - margin + 1e-6) break;
            if (x < margin - 1e-6) continue;
            if (keepClear.some((p)=>Math.abs(p - x) < margin + postHalf)) continue;
            each(x, i);
        }
    };
    if (style === 'picket-fence') {
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none
        }, ()=>{
            for (const ry of [
                0.08,
                0.23
            ])beam(b, 0, ry * k, L, ry * k + rise, 0, 0.03, 0.05, {
                flat: true
            });
            const w = FENCE.picket;
            repeat(FENCE.perCell, w / 2, (x, i)=>{
                const h = H + (o.r('h', i) - 0.5) * 2 * FENCE.uneven;
                picket(b, x + (o.r('x', i) - 0.5) * 0.02, yAt(x), w, 0.05, h, 0.065);
            });
        });
    } else if (style === 'rope-fence') {
        const stops = [
            ...new Set([
                0,
                ...posts,
                L
            ])
        ].sort((p, q)=>p - q);
        b.with({
            color: ROPE(),
            pattern: PATTERN.none
        }, ()=>{
            for(let i = 0; i + 1 < stops.length; i++){
                const a = stops[i], c = stops[i + 1];
                if (c - a < 0.02) continue;
                const sag = FENCE.sag * Math.min(1, c - a) * (0.8 + o.r('sag', i) * 0.4);
                for (const [ry, sg] of [
                    [
                        0.34,
                        sag
                    ],
                    [
                        0.19,
                        sag * 0.8
                    ]
                ]){
                    const pts = [];
                    for(let j = 0; j <= 4; j++){
                        const t = j / 4, x = a + (c - a) * t;
                        pts.push([
                            x,
                            yAt(x) + ry * k - sg * 4 * t * (1 - t),
                            0
                        ]);
                    }
                    tube(b, pts, 0.019, {
                        seg: 4
                    });
                }
            }
        });
    } else if (style === 'iron-railing') {
        b.with({
            color: IRON(),
            pattern: PATTERN.none
        }, ()=>{
            const w = FENCE.ironBar;
            beam(b, 0, H - 0.022, L, H - 0.022 + rise, 0, 0.024, 0.022, {
                flat: true
            });
            beam(b, 0, 0.06 * k, L, 0.06 * k + rise, 0, w + 0.004, w + 0.004, {
                flat: true
            });
            repeat(FENCE.ironBars, w / 2, (x)=>bar(b, x, yAt(x) + 0.06 * k, yAt(x) + H - 0.022, w));
        });
    } else {
        b.with({
            color: o.stone ?? PALETTE.stone,
            pattern: PATTERN.none
        }, ()=>{
            beam(b, 0, 0, L, rise, 0, 0.13, 0.05 * k);
            beam(b, 0, H - 0.055, L, H - 0.055 + rise, 0, 0.15, 0.055);
            const y0 = 0.05 * k, y1 = H - 0.055;
            const h = y1 - y0;
            repeat(4, 0.05, (x)=>b.at(translation(x, yAt(x) + y0, 0), ()=>b.lathe([
                        [
                            0.04,
                            0
                        ],
                        [
                            0.054,
                            h * 0.28
                        ],
                        [
                            0.03,
                            h * 0.62
                        ],
                        [
                            0.042,
                            h
                        ]
                    ], {
                        segments: 6
                    })));
        });
    }
    for(let i = 0; i < posts.length; i++){
        const x = posts[i];
        drawPost(b, style, x, yAt(x), {
            r: (...p)=>o.r('post', Math.round((phase + x) * 8), ...p),
            scale: k,
            stone: o.stone
        });
    }
}
export function drawGate(b, style, o) {
    const half = FENCE.gateHalf;
    for (const side of [
        -1,
        1
    ]){
        drawPost(b, style, side * half, 0, {
            ...o,
            tall: FENCE.gatePost,
            r: (...p)=>o.r('gatepost', side, ...p)
        });
    }
    if (style !== 'picket-fence' && style !== 'iron-railing') return;
    const hingeLeft = o.r('hinge') < 0.5;
    const open = (0.3 + o.r('open') * 0.45) * (o.r('way') < 0.5 ? 1 : -1);
    const postW = style === 'picket-fence' ? FENCE.post : FENCE.ironPost;
    const leaf = 2 * half - postW - 0.05;
    const hx = (hingeLeft ? -1 : 1) * (half - postW / 2 - 0.01);
    const turn = hingeLeft ? open : Math.PI - open;
    const c = Math.cos(turn), s = Math.sin(turn);
    b.at([
        c,
        0,
        -s,
        0,
        0,
        1,
        0,
        0,
        s,
        0,
        c,
        0,
        hx,
        0.03,
        0,
        1
    ], ()=>{
        drawSpan(b, style, {
            length: leaf,
            scale: (o.scale ?? 1) * 0.92,
            phase: 0.02,
            r: (...p)=>o.r('leaf', ...p)
        });
        if (style === 'picket-fence') {
            b.with({
                color: PALETTE.white
            }, ()=>beam(b, 0.02, 0.1, leaf - 0.02, 0.2, 0, 0.032, 0.045, {
                    flat: true
                }));
        }
    });
}
