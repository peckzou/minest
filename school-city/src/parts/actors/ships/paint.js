import { rand } from '../../../core/rand.js';
import { PALETTE, RAMPS } from '../../../style/palette.js';
function liveries() {
    return [
        [
            RAMPS.roof[0],
            PALETTE.yellow
        ],
        [
            RAMPS.roof[1],
            PALETTE.yellow
        ],
        [
            RAMPS.roof[3],
            PALETTE.yellow
        ],
        [
            PALETTE.redDark,
            PALETTE.white
        ],
        [
            RAMPS.roof[1],
            PALETTE.white
        ],
        [
            RAMPS.roof[4],
            PALETTE.yellow
        ]
    ];
}
export function shipPaint(look, kind = 'galleon') {
    const l = Math.abs(Math.round(look ?? 0));
    const r = (what)=>rand(l, 'ship-paint', kind, what);
    const all = liveries();
    const [upper, wale] = all[l % all.length];
    const marks = kind === 'cog' || kind === 'galley' ? [
        2,
        2,
        3,
        0
    ] : [
        1,
        0,
        1,
        3
    ];
    const emblems = [
        PALETTE.red,
        RAMPS.roof[1],
        PALETTE.redDark,
        RAMPS.roof[0]
    ];
    return {
        bottom: PALETTE.redDark,
        boot: RAMPS.wood[7],
        hull: r('wood') < 0.5 ? RAMPS.wood[3] : RAMPS.wood[7],
        upper,
        wale,
        rail: wale === PALETTE.white ? RAMPS.wood[5] : PALETTE.yellow,
        deck: RAMPS.wood[5],
        bulkhead: wale === PALETTE.white ? PALETTE.white : RAMPS.wall[5],
        port: PALETTE.metal,
        trim: wale,
        spar: RAMPS.wood[1],
        rope: RAMPS.wood[7],
        flag: [
            upper,
            wale === PALETTE.white ? PALETTE.white : PALETTE.yellow
        ],
        cloth: PALETTE.white,
        emblem: emblems[Math.floor(r('emblem') * emblems.length)],
        mark: marks[Math.floor(r('mark') * marks.length)],
        figurehead: Math.floor(r('figurehead') * 4)
    };
}
