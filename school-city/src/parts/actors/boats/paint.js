import { PALETTE, RAMPS } from '../../../style/palette.js';
function schemes() {
    return [
        [
            PALETTE.white,
            RAMPS.roof[0]
        ],
        [
            PALETTE.white,
            RAMPS.roof[1]
        ],
        [
            RAMPS.wall[0],
            PALETTE.white
        ],
        [
            PALETTE.white,
            RAMPS.roof[3]
        ],
        [
            RAMPS.wall[2],
            PALETTE.redDark
        ],
        [
            RAMPS.roof[1],
            PALETTE.white
        ],
        [
            RAMPS.wall[3],
            PALETTE.white
        ],
        [
            PALETTE.white,
            RAMPS.roof[2]
        ]
    ];
}
export const BOAT_LOOKS = 8;
export function boatPaint(look) {
    const all = schemes();
    const [topsides, strake] = all[Math.abs(Math.round(look ?? 0)) % all.length];
    return {
        bottom: PALETTE.redDark,
        topsides,
        strake,
        rail: RAMPS.wood[5],
        inside: PALETTE.wood,
        sole: RAMPS.wood[3],
        accent: strake === PALETTE.white ? topsides : strake,
        seat: RAMPS.wood[5],
        spar: RAMPS.wood[1]
    };
}
