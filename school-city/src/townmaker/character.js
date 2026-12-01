import { columnIndex, SIZE_X, SIZE_Z } from '../core/grid.js';
import { rand } from '../core/rand.js';
export const CHARACTERS = [
    'harbour',
    'marble',
    'castle',
    'market',
    'river',
    'farming',
    'hill',
    'gardens'
];
export const CHARACTER_NAMES = {
    harbour: 'harbour town',
    marble: 'marble city',
    castle: 'castle town',
    market: 'market town',
    river: 'river town',
    farming: 'farming village',
    hill: 'hill town',
    gardens: 'garden town'
};
export function islandTraits(site) {
    const t = site.terrain;
    const best = new Int32Array(SIZE_X * SIZE_Z);
    let flat = 0;
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const i = columnIndex(x, z);
            const h = t.height[i];
            if (h === 0 || h > 3) continue;
            let v = 1;
            if (x > 0 && z > 0 && t.height[i - 1] === h && t.height[i - SIZE_X] === h && t.height[i - SIZE_X - 1] === h) v = 1 + Math.min(best[i - 1], best[i - SIZE_X], best[i - SIZE_X - 1]);
            best[i] = v;
            flat = Math.max(flat, v);
        }
    }
    let river = 0, coast = 0;
    for(let i = 0; i < site.river.length; i++){
        if (site.river[i]) river++;
        if (site.waterDist[i] === 1) coast++;
    }
    return {
        flat,
        maxH: site.maxH,
        river,
        land: site.land,
        coast
    };
}
export function characterWeights(tr) {
    return {
        harbour: 1.2 + (tr.coast > 140 ? 0.8 : 0),
        marble: tr.flat >= 15 ? 3.4 : tr.flat >= 13 ? 2.6 : tr.flat >= 11 ? 1.6 : 0.4,
        castle: 1 + (tr.maxH >= 4 ? 0.8 : 0) + (tr.maxH >= 7 ? 0.6 : 0),
        market: 1.2 + (tr.flat >= 10 ? 0.5 : 0),
        river: tr.river >= 45 ? 3 : tr.river >= 30 ? 1 : 0,
        farming: tr.flat >= 12 ? 1.4 : 0.5,
        hill: tr.maxH >= 7 ? 3 : tr.maxH >= 5 ? 0.8 : 0.1,
        gardens: tr.flat >= 11 ? 1 : 0.4
    };
}
function weightedPick(seed, salt, w, skip) {
    let sum = 0;
    for (const c of CHARACTERS)if (!skip.has(c)) sum += w[c];
    let r = rand(seed, 'townmaker', 'character', salt) * sum;
    for (const c of CHARACTERS){
        if (skip.has(c)) continue;
        r -= w[c];
        if (r <= 0) return c;
    }
    return CHARACTERS.find((c)=>!skip.has(c)) ?? 'market';
}
const SUITED = 0.3;
export function rollCharacter(site, seed, avoid = [], force, never) {
    const traits = islandTraits(site);
    const w = characterWeights(traits);
    let skip = new Set(avoid);
    if (never) skip.add(never);
    if (!CHARACTERS.some((c)=>!skip.has(c) && w[c] >= SUITED)) {
        skip = new Set(never ? [
            never
        ] : []);
        const last = avoid[avoid.length - 1];
        if (last && CHARACTERS.some((c)=>c !== last && !skip.has(c) && w[c] > 0)) skip.add(last);
    } else if (avoid.length > 0) {
        for (const c of CHARACTERS)if (w[c] < SUITED) skip.add(c);
    }
    const primary = force ?? weightedPick(seed, 'primary', w, skip);
    const secondary = weightedPick(seed, 'secondary', w, new Set([
        primary
    ]));
    return {
        primary,
        secondary,
        traits
    };
}
export const PROMISES = {
    harbour: [
        [
            'warehouse'
        ],
        [
            'quay'
        ],
        [
            'lighthouse',
            'keepers-cottage'
        ],
        [
            'port'
        ],
        [
            'shipyard'
        ]
    ],
    marble: [
        [
            'temple'
        ],
        [
            'podium'
        ],
        [
            'stoa',
            'theatre'
        ],
        [
            'obelisk',
            'bandstand'
        ]
    ],
    castle: [
        [
            'keep'
        ],
        [
            'gatehouse',
            'castle-turret'
        ],
        [
            'smithy',
            'chapel'
        ]
    ],
    market: [
        [
            'town-hall'
        ],
        [
            'clock-tower'
        ],
        [
            'townhouse',
            'row-house'
        ],
        [
            'schoolhouse',
            'smithy'
        ]
    ],
    river: [
        [
            'stone-bridge',
            'bridge-shop'
        ],
        [
            'watermill',
            'boathouse'
        ],
        [
            'willow',
            'reed-bed'
        ]
    ],
    farming: [
        [
            'barn',
            'wheat-field'
        ],
        [
            'windmill',
            'mill-house'
        ],
        [
            'chapel'
        ]
    ],
    hill: [
        [
            'observatory',
            'lookout-cottage'
        ],
        [
            'cliff-house',
            'keep',
            'temple'
        ]
    ],
    gardens: [
        [
            'park-lawn',
            'bandstand'
        ],
        [
            'football-pitch',
            'tennis-court',
            'bowling-green',
            'basketball-court',
            'croquet-lawn'
        ]
    ]
};
