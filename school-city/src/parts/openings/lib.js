import { compose, rotationX, scaling, translation } from '../../core/mat4.js';
import { structureStyle } from '../../resolve/structures.js';
import { personalityOf } from '../../style/houses.js';
export function personaOf(ctx) {
    const s = ctx.structure;
    if (!s) return personalityOf(ctx.seed, 5);
    const rustic = ctx.plan.tags.get(s.id)?.has('rustic') ?? false;
    return personalityOf(s.seed, s.color, ctx.plan.roles.get(s.id)?.role, s.cells.length, rustic, structureStyle(ctx.plan.world, s));
}
export function rectPts(w, h, y0 = 0, cx = 0) {
    return [
        [
            cx - w / 2,
            y0
        ],
        [
            cx + w / 2,
            y0
        ],
        [
            cx + w / 2,
            y0 + h
        ],
        [
            cx - w / 2,
            y0 + h
        ]
    ];
}
export function archPts(w, straight, y0 = 0, cx = 0, segments = 8) {
    const r = w / 2;
    const pts = [
        [
            cx - r,
            y0
        ],
        [
            cx + r,
            y0
        ]
    ];
    for(let i = 0; i <= segments; i++){
        const a = i / segments * Math.PI;
        pts.push([
            cx + r * Math.cos(a),
            y0 + straight + r * Math.sin(a)
        ]);
    }
    return pts;
}
export function pointedPts(w, straight, peak, y0 = 0, cx = 0, segments = 4) {
    const r = w / 2;
    const pts = [
        [
            cx - r,
            y0
        ],
        [
            cx + r,
            y0
        ]
    ];
    for(let i = 0; i <= segments; i++){
        const t = i / segments;
        pts.push([
            cx + r * (1 - t) * (1 - t * 0.25),
            y0 + straight + peak * Math.sin(t * Math.PI / 2)
        ]);
    }
    for(let i = segments - 1; i >= 0; i--){
        const t = i / segments;
        pts.push([
            cx - r * (1 - t) * (1 - t * 0.25),
            y0 + straight + peak * Math.sin(t * Math.PI / 2)
        ]);
    }
    return pts;
}
export function circlePts(r, cx = 0, cy = 0, segments = 14) {
    const pts = [];
    for(let i = 0; i < segments; i++){
        const a = i / segments * Math.PI * 2;
        pts.push([
            cx + r * Math.cos(a),
            cy + r * Math.sin(a)
        ]);
    }
    return pts;
}
export function shrink(pts, by) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of pts){
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const sx = (x1 - x0 - 2 * by) / (x1 - x0), sy = (y1 - y0 - 2 * by) / (y1 - y0);
    return pts.map(([x, y])=>[
            cx + (x - cx) * sx,
            cy + (y - cy) * sy
        ]);
}
export function plate(b, pts, z0, z1) {
    b.at(rotationX(Math.PI / 2), ()=>b.extrude(pts.map(([x, y])=>[
                x,
                -y
            ]), z0, z1, {
            cap: 'top'
        }));
}
export function face(b, pts, z) {
    b.polygon(pts.map(([x, y])=>[
            x,
            y,
            z
        ]));
}
export function bar(b, x0, y0, x1, y1, w, z) {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * (w / 2), ny = dx / len * (w / 2);
    b.quad([
        x0 - nx,
        y0 - ny,
        z
    ], [
        x1 - nx,
        y1 - ny,
        z
    ], [
        x1 + nx,
        y1 + ny,
        z
    ], [
        x0 + nx,
        y0 + ny,
        z
    ]);
}
export function slab(b, x0, x1, y0, y1, z0, z1, skip = [
    'n'
]) {
    b.box([
        x0,
        y0,
        z0
    ], [
        x1,
        y1,
        z1
    ], {
        skip
    });
}
const BALL = [
    [
        0,
        -1
    ],
    [
        0.71,
        -0.71
    ],
    [
        1,
        0
    ],
    [
        0.71,
        0.71
    ],
    [
        0,
        1
    ]
];
export function bead(b, x, y, z, r, squash = 1) {
    b.at(compose(translation(x, y, z), scaling(r, r * squash, r)), ()=>b.lathe(BALL, {
            segments: 6
        }));
}
