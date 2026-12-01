import { rand } from '../../../core/rand.js';
import { freighterRig } from './freighter-rig.js';
import { shipShape, smooth } from './hull.js';
export const SHIP_KINDS = [
    'galleon',
    'cog',
    'galley',
    'barge',
    'freighter'
];
function railOf(waist, aft, aftAt, fore, foreAt, poop = 0, poopAt = 0.12) {
    return (t)=>waist + (aft - waist) * smooth((aftAt - t) / 0.055) + poop * smooth((poopAt - t) / 0.05) + (fore - waist) * smooth((t - foreAt) / 0.05);
}
function mast(hull, t, head, r0, top, rake) {
    const foot = hull.deck(t);
    return {
        z: hull.z(t, foot),
        foot,
        head,
        r0,
        r1: r0 * 0.5,
        rake,
        top
    };
}
export function onMast(m, y) {
    return [
        0,
        y,
        m.z - Math.tan(m.rake) * (y - m.foot)
    ];
}
function galleon(look) {
    const r = (what)=>rand(look, 'galleon-rig', what);
    const spec = {
        length: 5.5,
        beam: 1.5,
        draft: 0.36,
        widest: 0.46,
        widestY: 0.3,
        transom: 0.66,
        bowPoint: 0.72,
        stemRake: 0.34,
        transomRake: 0.1,
        round: 0.32,
        vee: 0.7,
        tumble: 0.17,
        rail: railOf(0.66, 1.3, 0.31, 0.98, 0.79, 0.17, 0.12),
        decks: [
            {
                t0: 0,
                t1: 0.1,
                y: 1.3
            },
            {
                t0: 0.1,
                t1: 0.29,
                y: 1.13
            },
            {
                t0: 0.29,
                t1: 0.78,
                y: 0.5
            },
            {
                t0: 0.78,
                t1: 1,
                y: 0.8
            }
        ],
        skin: 0.05,
        stations: [
            0,
            0.04,
            0.1,
            0.16,
            0.22,
            0.255,
            0.29,
            0.33,
            0.4,
            0.48,
            0.56,
            0.64,
            0.71,
            0.74,
            0.78,
            0.83,
            0.87,
            0.91,
            0.945,
            0.975,
            1
        ]
    };
    const hull = shipShape(spec);
    const rake = 0.04 + 0.03 * r('rake');
    const masts = [
        mast(hull, 0.73, 3.9, 0.07, 2.42, rake * 0.6),
        mast(hull, 0.49, 4.55, 0.085, 2.78, rake),
        mast(hull, 0.19, 3.2, 0.055, 2.3, rake * 1.3)
    ];
    const [fore, main, miz] = masts;
    const k = 1 + (r('sails') - 0.5) * 0.08;
    const sails = [
        {
            kind: 'square',
            mast: 0,
            at: onMast(fore, 2.28),
            head: 1.55 * k,
            foot: 1.8 * k,
            drop: 1.22,
            belly: 0.3,
            order: 2
        },
        {
            kind: 'square',
            mast: 0,
            at: onMast(fore, 3.48),
            head: 1.0 * k,
            foot: 1.38 * k,
            drop: 0.98,
            belly: 0.22,
            order: 0
        },
        {
            kind: 'square',
            mast: 1,
            at: onMast(main, 2.64),
            head: 1.82 * k,
            foot: 2.1 * k,
            drop: 1.6,
            belly: 0.36,
            order: 3
        },
        {
            kind: 'square',
            mast: 1,
            at: onMast(main, 4.05),
            head: 1.18 * k,
            foot: 1.62 * k,
            drop: 1.12,
            belly: 0.26,
            order: 1
        },
        {
            kind: 'lateen',
            mast: 2,
            at: onMast(miz, 2.0),
            head: 0,
            foot: 0,
            drop: 0,
            belly: 0.2,
            yardFore: [
                0,
                -0.62,
                0.95
            ],
            yardAft: [
                0,
                1.0,
                -1.55
            ],
            order: 4
        }
    ];
    const sternZ = hull.z(0, spec.rail(0));
    return {
        kind: 'galleon',
        spec,
        hull,
        stern: hull.z(0, 0) - 0.05,
        bow: hull.z(1, 0.5) + 0.8,
        halfBeam: spec.beam / 2,
        masts,
        sails,
        pennant: {
            at: onMast(main, main.head - 0.02),
            length: 1.7
        },
        ensign: {
            at: [
                0,
                spec.rail(0) + 0.62,
                sternZ - 0.14
            ],
            length: 0.62
        },
        gangway: [
            hull.outer(0.55, spec.rail(0.55)),
            spec.rail(0.55),
            hull.z(0.55, 0.5)
        ],
        lanterns: [
            [
                0,
                spec.rail(0) + 0.2,
                sternZ + 0.02
            ],
            [
                -0.42,
                spec.rail(0) + 0.14,
                sternZ + 0.04
            ],
            [
                0.42,
                spec.rail(0) + 0.14,
                sternZ + 0.04
            ]
        ],
        oars: null,
        crew: [
            [
                0.3,
                0.5,
                hull.z(0.6, 0.5)
            ],
            [
                -0.25,
                0.5,
                hull.z(0.42, 0.5)
            ],
            [
                0.1,
                1.13,
                hull.z(0.22, 1.13)
            ],
            [
                -0.2,
                0.8,
                hull.z(0.85, 0.8)
            ]
        ]
    };
}
function cog(look) {
    const r = (what)=>rand(look, 'cog-rig', what);
    const spec = {
        length: 3.9,
        beam: 1.5,
        draft: 0.32,
        widest: 0.5,
        widestY: 0.24,
        transom: 0.34,
        bowPoint: 0.95,
        stemRake: 0.62,
        transomRake: 0.36,
        round: 0.28,
        vee: 0.6,
        tumble: 0.06,
        rail: railOf(0.68, 0.98, 0.2, 0.96, 0.83, 0.05, 0.06),
        decks: [
            {
                t0: 0,
                t1: 0.21,
                y: 0.98
            },
            {
                t0: 0.21,
                t1: 0.82,
                y: 0.52
            },
            {
                t0: 0.82,
                t1: 1,
                y: 0.9
            }
        ],
        skin: 0.05,
        stations: [
            0,
            0.05,
            0.11,
            0.17,
            0.21,
            0.25,
            0.32,
            0.4,
            0.5,
            0.6,
            0.68,
            0.75,
            0.82,
            0.86,
            0.9,
            0.94,
            0.97,
            1
        ]
    };
    const hull = shipShape(spec);
    const main = mast(hull, 0.53, 3.75, 0.085, 3.05, 0.02 + 0.03 * r('rake'));
    const k = 1 + (r('sails') - 0.5) * 0.08;
    return {
        kind: 'cog',
        spec,
        hull,
        stern: hull.z(0, 0) - 0.12,
        bow: hull.z(1, 0.3) + 0.1,
        halfBeam: spec.beam / 2,
        masts: [
            main
        ],
        sails: [
            {
                kind: 'square',
                mast: 0,
                at: onMast(main, 2.86),
                head: 2.2 * k,
                foot: 2.35 * k,
                drop: 1.95,
                belly: 0.4,
                order: 0
            }
        ],
        pennant: {
            at: onMast(main, main.head - 0.02),
            length: 1.3
        },
        ensign: {
            at: [
                0,
                spec.rail(0) + 0.72,
                hull.z(0, spec.rail(0)) + 0.08
            ],
            length: 0.5
        },
        gangway: [
            hull.outer(0.5, spec.rail(0.5)),
            spec.rail(0.5),
            hull.z(0.42, 0.52)
        ],
        lanterns: [
            [
                0,
                spec.rail(0) + 0.3,
                hull.z(0, spec.rail(0)) + 0.12
            ]
        ],
        oars: null,
        crew: [
            [
                0.3,
                0.52,
                hull.z(0.62, 0.52)
            ],
            [
                -0.3,
                0.52,
                hull.z(0.36, 0.52)
            ],
            [
                0,
                0.98,
                hull.z(0.1, 0.98)
            ]
        ]
    };
}
function galley(look) {
    const r = (what)=>rand(look, 'galley-rig', what);
    const spec = {
        length: 5.8,
        beam: 0.95,
        draft: 0.2,
        widest: 0.48,
        widestY: 0.2,
        transom: 0.32,
        bowPoint: 1.25,
        stemRake: 0.3,
        transomRake: 0.6,
        round: 0.4,
        vee: 0.85,
        tumble: 0.05,
        rail: railOf(0.36, 0.62, 0.1, 0.52, 0.9),
        decks: [
            {
                t0: 0,
                t1: 0.12,
                y: 0.5
            },
            {
                t0: 0.12,
                t1: 0.9,
                y: 0.26
            },
            {
                t0: 0.9,
                t1: 1,
                y: 0.4
            }
        ],
        skin: 0.04,
        stations: [
            0,
            0.04,
            0.08,
            0.12,
            0.16,
            0.22,
            0.3,
            0.38,
            0.46,
            0.54,
            0.62,
            0.7,
            0.78,
            0.86,
            0.9,
            0.94,
            0.97,
            1
        ]
    };
    const hull = shipShape(spec);
    const main = mast(hull, 0.6, 3.0, 0.065, null, 0.01 + 0.02 * r('rake'));
    return {
        kind: 'galley',
        spec,
        hull,
        stern: hull.z(0, 0) - 0.2,
        bow: hull.z(1, 0) + 0.62,
        halfBeam: spec.beam / 2 + 0.16,
        masts: [
            main
        ],
        sails: [
            {
                kind: 'square',
                mast: 0,
                at: onMast(main, 2.82),
                head: 2.1,
                foot: 2.2,
                drop: 1.7,
                belly: 0.34,
                order: 0
            }
        ],
        pennant: {
            at: onMast(main, main.head - 0.02),
            length: 1.1
        },
        ensign: null,
        gangway: [
            hull.outer(0.5, spec.rail(0.5)) + 0.14,
            spec.rail(0.5),
            hull.z(0.5, 0.26)
        ],
        lanterns: [],
        oars: {
            count: 10,
            z0: hull.z(0.22, 0.4),
            z1: hull.z(0.84, 0.4),
            x: spec.beam / 2 + 0.12,
            y: 0.42,
            length: 1.55
        },
        crew: [
            [
                0.2,
                0.5,
                hull.z(0.05, 0.5)
            ],
            [
                -0.2,
                0.26,
                hull.z(0.5, 0.26)
            ],
            [
                0.0,
                0.4,
                hull.z(0.95, 0.4)
            ]
        ]
    };
}
function barge(look) {
    void look;
    const spec = {
        length: 3.0,
        beam: 1.05,
        draft: 0.14,
        widest: 0.5,
        widestY: 0.14,
        transom: 0.82,
        bowPoint: 0.35,
        stemRake: 0.9,
        transomRake: 0.7,
        round: 0.22,
        vee: 0.3,
        tumble: 0.02,
        rail: railOf(0.27, 0.32, 0.08, 0.34, 0.92),
        decks: [
            {
                t0: 0,
                t1: 1,
                y: 0.2
            }
        ],
        skin: 0.04,
        stations: [
            0,
            0.04,
            0.1,
            0.2,
            0.32,
            0.44,
            0.56,
            0.68,
            0.8,
            0.9,
            0.96,
            1
        ]
    };
    const hull = shipShape(spec);
    const main = mast(hull, 0.74, 1.55, 0.04, null, 0);
    return {
        kind: 'barge',
        spec,
        hull,
        stern: hull.z(0, 0) - 0.12,
        bow: hull.z(1, 0) + 0.1,
        halfBeam: spec.beam / 2,
        masts: [
            main
        ],
        sails: [
            {
                kind: 'square',
                mast: 0,
                at: onMast(main, 1.45),
                head: 0.8,
                foot: 0.95,
                drop: 0.95,
                belly: 0.16,
                order: 0
            }
        ],
        pennant: null,
        ensign: null,
        gangway: [
            hull.outer(0.5, spec.rail(0.5)),
            spec.rail(0.5),
            0
        ],
        lanterns: [
            [
                0.3,
                spec.rail(0.95) + 0.25,
                hull.z(0.95, 0.3)
            ]
        ],
        oars: null,
        crew: [
            [
                0,
                0.2,
                hull.z(0.12, 0.2)
            ]
        ]
    };
}
const RIGS = new Map();
export function rigOf(kind, look = 0) {
    const k = `${kind}:${look}`;
    let rig = RIGS.get(k);
    if (!rig) {
        rig = kind === 'galleon' ? galleon(look) : kind === 'cog' ? cog(look) : kind === 'galley' ? galley(look) : kind === 'freighter' ? freighterRig(look) : barge(look);
        RIGS.set(k, rig);
    }
    return rig;
}
export const shipIndex = (kind)=>SHIP_KINDS.indexOf(kind);
export const shipOfIndex = (i)=>SHIP_KINDS[Math.max(0, Math.min(SHIP_KINDS.length - 1, Math.round(i)))];
