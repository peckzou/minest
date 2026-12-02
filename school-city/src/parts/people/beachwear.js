import { rand } from '../../core/rand.js';
import { compose, rotationX, scaling, translation } from '../../core/mat4.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { smoothLathe } from '../../gen/soft.js';
import { PALETTE } from '../../style/palette.js';
import { BEACH_COLOURS } from '../../style/scenes.js';
import { drawSunHat } from './beach.js';
export const BEACHWEAR = [
    'bather',
    'bather-face',
    'bather-towel'
];
export function isBeachWear(c) {
    return c === 'bather' || c === 'bather-face' || c === 'bather-towel';
}
const pick = (xs, r)=>xs[Math.min(xs.length - 1, Math.floor(r * xs.length))];
export function inCostume(look, id) {
    return look.child || rand(0, id, 'beach-costume') < 0.72;
}
export function sunHat(look, id) {
    return rand(0, id, 'beach-hat') < (look.child ? 0.4 : 0.62);
}
export function costumeColour(id) {
    return pick(BEACH_COLOURS.costumes, rand(0, id, 'beach-colour'));
}
export function towelColour(id) {
    return pick(BEACH_COLOURS.towels, rand(0, id, 'beach-towel'));
}
export function beachLook(base, _wear, id) {
    if (inCostume(base, id)) {
        const c = costumeColour(id);
        return {
            ...base,
            top: c,
            bottom: c,
            dress: true,
            hat: 'none'
        };
    }
    return {
        ...base,
        top: PALETTE.white,
        bottom: '#e8d7b0',
        dress: false,
        hat: 'none'
    };
}
function stripes(b, look) {
    const g = look.girth;
    b.setInk('stripes').setColor(PALETTE.white).setPattern(PATTERN.none);
    b.at(scaling(g, 1, 0.8), ()=>{
        b.lathe([
            [
                0.0602,
                0.205
            ],
            [
                0.0582,
                0.222
            ]
        ], {
            segments: 10
        });
        b.lathe([
            [
                0.0718,
                0.135
            ],
            [
                0.068,
                0.152
            ]
        ], {
            segments: 10
        });
        b.lathe([
            [
                0.0835,
                0.066
            ],
            [
                0.0832,
                0.082
            ]
        ], {
            segments: 10
        });
    });
}
function towelHood(b, rig, colour) {
    const r = rig.head, cy = rig.headY;
    b.setInk('towel').setColor(colour).setPattern(PATTERN.cloth);
    const prof = [
        [
            0.085,
            rig.shoulderY - 0.05
        ],
        [
            0.08,
            rig.shoulderY + 0.005
        ],
        [
            r * 1.25,
            cy - r * 0.2
        ],
        [
            r * 1.18,
            cy + r * 0.55
        ],
        [
            r * 0.7,
            cy + r * 1.12
        ],
        [
            0,
            cy + r * 1.22
        ]
    ];
    smoothLathe(b, prof, {
        segments: 12,
        start: Math.PI * 0.62,
        sweep: Math.PI * 1.76,
        crease: 1.2
    });
    b.lathe([
        ...prof
    ].reverse().map(([x, y])=>[
            Math.max(0, x - 0.004),
            y
        ]), {
        segments: 12,
        start: Math.PI * 0.62,
        sweep: Math.PI * 1.76
    });
}
export function beachMesh(look, rig, wear, id) {
    const b = new MeshBuilder({
        ink: `${id}:beach`
    });
    b.setPattern(PATTERN.none);
    const costume = inCostume(look, id);
    if (costume && look.dress) stripes(b, look);
    const hat = pick(BEACH_COLOURS.hats, rand(0, id, 'beach-hat-colour'));
    const band = pick(BEACH_COLOURS.hatBands, rand(0, id, 'beach-band'));
    const r = rig.head, cy = rig.headY;
    if (wear === 'bather-towel') towelHood(b, rig, towelColour(id));
    else if (wear === 'bather-face') {
        b.at(compose(translation(0, cy + r * 0.1, r * 0.95), rotationX(Math.PI / 2)), ()=>drawSunHat(b, hat, band, r * 0.95));
    } else if (sunHat(look, id)) {
        b.at(compose(translation(0, cy, 0), rotationX(-0.16), translation(0, r * 0.52, 0)), ()=>drawSunHat(b, hat, band, r * 0.95));
    }
    const out = b.build();
    return out.position.length > 0 ? out : null;
}
