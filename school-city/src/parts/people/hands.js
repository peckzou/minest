import { RAID_SHAFTS } from './raid-gear.js';
export function handReach(rig) {
    return rig.arm - 0.015;
}
export function shoulderOf(rig, side) {
    return [
        side * rig.shoulderX,
        rig.shoulderY,
        0
    ];
}
function bodyFrame(pose, rig) {
    const cl = Math.cos(pose.lean), sl = Math.sin(pose.lean);
    const ct = Math.cos(pose.twist), st = Math.sin(pose.twist);
    const x = [
        ct,
        0,
        -st
    ], y = [
        st * sl,
        cl,
        ct * sl
    ], z = [
        st * cl,
        -sl,
        ct * cl
    ];
    const t = [
        -rig.hipY * y[0],
        rig.hipY + pose.lift - rig.hipY * y[1],
        -rig.hipY * y[2]
    ];
    return {
        x,
        y,
        z,
        t
    };
}
export function bodyToFigure(p, pose, rig) {
    const { x, y, z, t } = bodyFrame(pose, rig);
    return [
        x[0] * p[0] + y[0] * p[1] + z[0] * p[2] + t[0],
        x[1] * p[0] + y[1] * p[1] + z[1] * p[2] + t[1],
        x[2] * p[0] + y[2] * p[1] + z[2] * p[2] + t[2]
    ];
}
export function figureToBody(p, pose, rig) {
    const { x, y, z, t } = bodyFrame(pose, rig);
    const d = [
        p[0] - t[0],
        p[1] - t[1],
        p[2] - t[2]
    ];
    return [
        x[0] * d[0] + x[1] * d[1] + x[2] * d[2],
        y[0] * d[0] + y[1] * d[1] + y[2] * d[2],
        z[0] * d[0] + z[1] * d[1] + z[2] * d[2]
    ];
}
export function aimArm(pose, rig, side, target) {
    const sh = shoulderOf(rig, side);
    const dx = target[0] - sh[0], dy = target[1] - sh[1], dz = target[2] - sh[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const swing = Math.asin(Math.max(-1, Math.min(1, dz / len)));
    const spread = Math.atan2(dx / len, -dy / len);
    if (side > 0) {
        pose.armR = swing;
        pose.outR = spread;
    } else {
        pose.armL = swing;
        pose.outL = -spread;
    }
}
export function handOf(pose, rig, side) {
    const s = side > 0 ? pose.armR : pose.armL;
    const o = side > 0 ? pose.outR : -pose.outL;
    const h = handReach(rig), sh = shoulderOf(rig, side);
    return [
        sh[0] + h * Math.cos(s) * Math.sin(o),
        sh[1] - h * Math.cos(s) * Math.cos(o),
        sh[2] + h * Math.sin(s)
    ];
}
function onLine(a, b, centre, r, prefer) {
    const d = [
        b[0] - a[0],
        b[1] - a[1],
        b[2] - a[2]
    ];
    const f = [
        a[0] - centre[0],
        a[1] - centre[1],
        a[2] - centre[2]
    ];
    const A = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], B = 2 * (f[0] * d[0] + f[1] * d[1] + f[2] * d[2]), C = f[0] * f[0] + f[1] * f[1] + f[2] * f[2] - r * r;
    const disc = B * B - 4 * A * C;
    if (disc < 0) return -B / (2 * A);
    const t1 = (-B - Math.sqrt(disc)) / (2 * A), t2 = (-B + Math.sqrt(disc)) / (2 * A);
    return Math.abs(t1 - prefer) < Math.abs(t2 - prefer) ? t1 : t2;
}
export function holdLong(pose, rig, from, to) {
    const a = figureToBody(from, pose, rig), b = figureToBody(to, pose, rig);
    const h = handReach(rig);
    const tR = onLine(a, b, shoulderOf(rig, 1), h, 1);
    let tL = onLine(a, b, shoulderOf(rig, -1), h, 0);
    if (tL > tR - 0.12) tL = onLine(a, b, shoulderOf(rig, -1), h, -1);
    const at = (t)=>[
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t,
            a[2] + (b[2] - a[2]) * t
        ];
    aimArm(pose, rig, 1, at(tR));
    aimArm(pose, rig, -1, at(tL));
    const y = norm([
        to[0] - from[0],
        to[1] - from[1],
        to[2] - from[2]
    ]);
    let x = norm(cross(y, [
        0,
        0,
        1
    ]));
    if (!Number.isFinite(x[0])) x = [
        1,
        0,
        0
    ];
    const z = cross(x, y);
    return {
        m: [
            x[0],
            x[1],
            x[2],
            0,
            y[0],
            y[1],
            y[2],
            0,
            z[0],
            z[1],
            z[2],
            0,
            from[0],
            from[1],
            from[2],
            1
        ],
        gripR: bodyToFigure(at(tR), pose, rig),
        gripL: bodyToFigure(at(tL), pose, rig)
    };
}
const cross = (a, b)=>[
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
const norm = (v)=>{
    const l = Math.hypot(v[0], v[1], v[2]);
    return [
        v[0] / l,
        v[1] / l,
        v[2] / l
    ];
};
export function longToolLine(tool, pose) {
    switch(tool){
        case 'broom':
            {
                const sw = pose.twist;
                return [
                    [
                        sw * 0.2,
                        0.01,
                        0.25
                    ],
                    [
                        sw * 0.05,
                        0.3,
                        0.02
                    ]
                ];
            }
        case 'scythe':
            {
                const sw = pose.twist;
                return [
                    [
                        sw * 0.35 - 0.04,
                        0.03,
                        0.26
                    ],
                    [
                        0.02,
                        0.29,
                        0.03
                    ]
                ];
            }
        case 'rod':
            return [
                [
                    0,
                    0.24,
                    0.02
                ],
                [
                    0,
                    0.49,
                    0.46
                ]
            ];
    }
}
export function loadGrips(hold, at) {
    const [x, y, z] = at;
    switch(hold){
        case 'shoulder':
            return {
                R: [
                    0.07,
                    0.335,
                    0.03
                ],
                L: null
            };
        case 'shoulderL':
            return {
                R: null,
                L: [
                    -0.07,
                    0.335,
                    0.03
                ]
            };
        case 'head':
            return {
                R: null,
                L: null
            };
        case 'high':
            return {
                R: [
                    x - 0.005,
                    y - 0.008,
                    z - 0.01
                ],
                L: null
            };
        case 'yoke':
            return {
                R: [
                    0.145,
                    0.285,
                    0.035
                ],
                L: [
                    -0.145,
                    0.285,
                    0.035
                ]
            };
        case 'side':
            return {
                R: [
                    0.115,
                    0.18,
                    0.03
                ],
                L: null
            };
        case 'chest':
            return {
                R: [
                    x + 0.04,
                    y + 0.02,
                    z - 0.01
                ],
                L: [
                    x - 0.04,
                    y + 0.02,
                    z - 0.01
                ]
            };
        case 'pole':
            return {
                R: [
                    x,
                    y - 0.17,
                    z
                ],
                L: null
            };
        case 'push':
            return {
                R: [
                    0.104,
                    0.184,
                    0.06
                ],
                L: [
                    -0.104,
                    0.184,
                    0.06
                ]
            };
    }
}
export const SHAFTS = {
    pike: [
        [
            0.085,
            0.0,
            0.05
        ],
        [
            0.085,
            0.66,
            0.05
        ]
    ],
    torch: [
        [
            0.085,
            0.12,
            0.07
        ],
        [
            0.085,
            0.32,
            0.09
        ]
    ],
    lance: [
        [
            0.09,
            0.06,
            0.06
        ],
        [
            0.09,
            0.8,
            0.07
        ]
    ],
    ...RAID_SHAFTS
};
export function shaftGrip(rig, [a, b]) {
    const t = Math.max(0, Math.min(1, onLine(a, b, shoulderOf(rig, 1), handReach(rig), 0)));
    return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t
    ];
}
export const JUGGLE = {
    'balls-a': [
        [
            0.045,
            0.29,
            0.085
        ],
        [
            -0.045,
            0.25,
            0.085
        ]
    ],
    'balls-b': [
        [
            0.045,
            0.25,
            0.085
        ],
        [
            -0.045,
            0.29,
            0.085
        ]
    ]
};
export const CHEST_TOOLS = {
    sack: [
        [
            0.05,
            0.2,
            0.085
        ],
        [
            -0.05,
            0.2,
            0.085
        ]
    ],
    tray: [
        [
            0.06,
            0.18,
            0.07
        ],
        [
            -0.06,
            0.18,
            0.07
        ]
    ],
    book: [
        [
            0.045,
            0.205,
            0.072
        ],
        [
            -0.045,
            0.205,
            0.072
        ]
    ]
};
export function applyHold(pose, rig, h) {
    const shaft = h.tool ? SHAFTS[h.tool] : undefined;
    if (shaft) {
        aimArm(pose, rig, 1, shaftGrip(rig, shaft));
        return null;
    }
    const balls = h.tool ? JUGGLE[h.tool] : undefined;
    if (balls) {
        aimArm(pose, rig, 1, balls[0]);
        aimArm(pose, rig, -1, balls[1]);
        return null;
    }
    if (h.tool === 'broom' || h.tool === 'scythe' || h.tool === 'rod') {
        const [from, to] = longToolLine(h.tool, pose);
        const held = holdLong(pose, rig, from, to);
        return h.tool === 'rod' ? [
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1
        ] : held.m;
    }
    const chest = h.tool ? CHEST_TOOLS[h.tool] : undefined;
    if (chest) {
        aimArm(pose, rig, 1, chest[0]);
        aimArm(pose, rig, -1, chest[1]);
        return null;
    }
    if (h.load && h.hold && h.anchor) {
        const g = loadGrips(h.hold, h.anchor);
        if (g.R) aimArm(pose, rig, 1, g.R);
        if (g.L) aimArm(pose, rig, -1, g.L);
    }
    return null;
}
