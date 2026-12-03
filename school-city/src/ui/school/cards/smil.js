const n = (x)=>String(Math.round(x * 1000) / 1000);
const EASE = '.42 0 .58 1';
const OUT = '.2 .8 .3 1';
export const esc = (s)=>s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function at(a) {
    return Object.entries(a).filter(([, v])=>v !== undefined && v !== false).map(([k, v])=>` ${k}="${typeof v === 'number' ? n(v) : esc(String(v))}"`).join('');
}
function frames(kf, T) {
    const k = [
        ...kf
    ].sort((a, b)=>a[0] - b[0]).map(([t, v])=>[
            Math.max(0, Math.min(T, t)),
            v
        ]);
    if (!k.length) throw new Error('no keyframes');
    if (k[0][0] > 0) k.unshift([
        0,
        k[0][1]
    ]);
    if (k[k.length - 1][0] < T) k.push([
        T,
        k[k.length - 1][1]
    ]);
    for(let i = 1; i < k.length; i++)if (k[i][0] <= k[i - 1][0]) k[i] = [
        Math.min(T, k[i - 1][0] + 0.0005),
        k[i][1]
    ];
    return {
        times: k.map(([t])=>n(t / T)).join(';'),
        values: k.map(([, v])=>typeof v === 'number' ? n(v) : v).join(';'),
        segs: k.length - 1
    };
}
export function anim(attr, kf, T, mode = 'ease') {
    const f = frames(kf, T);
    const spline = mode === 'ease' || mode === 'out' ? ` calcMode="spline" keySplines="${Array(f.segs).fill(mode === 'out' ? OUT : EASE).join(';')}"` : mode === 'discrete' ? ' calcMode="discrete"' : '';
    return `<animate attributeName="${attr}" dur="${n(T)}s" repeatCount="indefinite" keyTimes="${f.times}" values="${f.values}"${spline}/>`;
}
export function tf(type, kf, T, mode = 'ease') {
    const f = frames(kf, T);
    const spline = mode === 'ease' || mode === 'out' ? ` calcMode="spline" keySplines="${Array(f.segs).fill(mode === 'out' ? OUT : EASE).join(';')}"` : mode === 'discrete' ? ' calcMode="discrete"' : '';
    return `<animateTransform attributeName="transform" type="${type}" dur="${n(T)}s" repeatCount="indefinite" keyTimes="${f.times}" values="${f.values}"${spline}/>`;
}
export function show(t0, T, t1 = T - 0.45, fade = 0.22) {
    if (t0 <= 0) return anim('opacity', [
        [
            0,
            1
        ],
        [
            t1,
            1
        ],
        [
            t1 + fade,
            0
        ]
    ], T, 'linear');
    return anim('opacity', [
        [
            0,
            0
        ],
        [
            t0,
            0
        ],
        [
            t0 + fade,
            1
        ],
        [
            t1,
            1
        ],
        [
            t1 + fade,
            0
        ]
    ], T, 'linear');
}
export function pop(x, y, t0, T, inner, t1 = T - 0.45) {
    const t = Math.max(0.001, t0);
    return `<g transform="translate(${n(x)} ${n(y)})"><g>${tf('scale', [
        [
            0,
            0
        ],
        [
            t,
            0
        ],
        [
            t + 0.22,
            1.18
        ],
        [
            t + 0.36,
            1
        ],
        [
            t1,
            1
        ],
        [
            t1 + 0.25,
            0
        ]
    ], T, 'linear')}${inner}</g></g>`;
}
export function walk(kf, T, inner, mode = 'ease') {
    const k = kf.map(([t, x, y])=>[
            t,
            `${n(x)} ${n(y)}`
        ]);
    return `<g transform="translate(${n(kf[0][1])} ${n(kf[0][2])})">${tf('translate', k, T, mode)}${inner}</g>`;
}
export function turn(kf, cx, cy, T, inner, mode = 'ease') {
    const k = kf.map(([t, a])=>[
            t,
            `${a} ${n(cx)} ${n(cy)}`
        ]);
    return `<g>${tf('rotate', k, T, mode)}${inner}</g>`;
}
export function draw(len, t0, t1, T, end = T - 0.45) {
    return ` stroke-dasharray="${n(len)} ${n(len)}" stroke-dashoffset="${n(len)}">${anim('stroke-dashoffset', [
        [
            0,
            len
        ],
        [
            t0,
            len
        ],
        [
            t1,
            0
        ],
        [
            end,
            0
        ],
        [
            end + 0.3,
            len
        ]
    ], T, 'ease')}`;
}
export function ticker(x, y, steps, T, attrs = {}) {
    return steps.map(([t, s], i)=>{
        const next = steps[i + 1]?.[0] ?? T - 0.45;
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
        return `<text${at({
            x,
            y,
            ...attrs
        })}>${anim('opacity', kf, T, 'discrete')}${esc(s)}</text>`;
    }).join('');
}
export const swap = (attr, kf, T)=>anim(attr, kf, T, 'discrete');
export function rnd(seed) {
    let a = seed >>> 0;
    return ()=>{
        a = a + 0x6d2b79f5 >>> 0;
        let t = a;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
export function seedOf(s) {
    let h = 2166136261;
    for(let i = 0; i < s.length; i++)h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
}
export function sparkle(x, y, t, T, color = '#ffd96e', r = 16) {
    const rays = [
        0,
        45,
        90,
        135,
        180,
        225,
        270,
        315
    ].map((a)=>{
        const rad = a * Math.PI / 180;
        const x1 = Math.cos(rad) * r * 0.45, y1 = Math.sin(rad) * r * 0.45, x2 = Math.cos(rad) * r, y2 = Math.sin(rad) * r;
        return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`;
    }).join('');
    return `<g transform="translate(${n(x)} ${n(y)})"><g>${tf('scale', [
        [
            0,
            0.2
        ],
        [
            t,
            0.2
        ],
        [
            t + 0.35,
            1.25
        ],
        [
            t + 0.5,
            1.25
        ]
    ], T, 'out')}${anim('opacity', [
        [
            0,
            0
        ],
        [
            t,
            0
        ],
        [
            t + 0.08,
            1
        ],
        [
            t + 0.55,
            0
        ]
    ], T, 'linear')}${rays}</g></g>`;
}
