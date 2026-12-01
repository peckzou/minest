import { basketball } from './basketball.js';
import { tennis } from './tennis.js';
import { football } from './football.js';
import { bowls, croquet, race } from './lawn.js';
function lines(c, i, n, back = 0.45) {
    const side = i % 2 === 0 ? -1 : 1;
    const k = Math.floor(i / 2), per = Math.ceil(n / 2);
    const v = (k - (per - 1) / 2) * Math.min(0.42, c.hw * 1.6 / Math.max(1, per));
    return [
        side * Math.min(back, c.hl * 0.6),
        v
    ];
}
export const SPORTS = {
    'basketball-court': {
        min: 2,
        max: 6,
        tag: 'field:play',
        who: 'all',
        make: (c, a, o)=>basketball(c, a, o),
        spot: (c, i, n)=>lines(c, i, n)
    },
    'tennis-court': {
        min: 2,
        max: 4,
        tag: 'field:racket',
        who: 'adults',
        make: (c, a, o)=>tennis(c, a, o),
        spot: (c, i)=>[
                (i % 2 === 0 ? -1 : 1) * (i < 2 ? c.hl - 0.1 : c.hl * 0.35),
                i < 2 ? 0.1 : -0.2
            ]
    },
    'football-pitch': {
        min: 2,
        max: 8,
        tag: 'field:play',
        who: 'all',
        make: (c, a, o)=>football(c, a, o),
        spot: (c, i, n)=>lines(c, i, n, c.hl * 0.45)
    },
    'bowling-green': {
        min: 2,
        max: 4,
        tag: 'field:play',
        who: 'adults',
        make: (c, a, o)=>bowls(c, a, o),
        spot: (c, i, n)=>lines(c, i, n, c.hl * 0.5)
    },
    'boules-court': {
        min: 2,
        max: 4,
        tag: 'field:play',
        who: 'adults',
        make: (c, a, o)=>bowls(c, a, o),
        spot: (c, i)=>[
                -c.hl + 0.15 + i * 0.22,
                0
            ]
    },
    'croquet-lawn': {
        min: 2,
        max: 4,
        tag: 'field:mallet',
        who: 'adults',
        make: (c, a, o)=>croquet(c, a, o),
        spot: (c, i)=>[
                -c.hl * 0.8,
                -c.hw * 0.6 + i * 0.25
            ]
    },
    'running-track': {
        min: 2,
        max: 4,
        tag: 'field:play',
        who: 'children',
        make: (c, a, o)=>race(c, a, o),
        spot: (c, i)=>[
                -c.hl + 0.2 + i * 0.2,
                0
            ]
    },
    'kickabout-green': {
        min: 2,
        max: 6,
        tag: 'field:play',
        who: 'children',
        make: (c, a, o)=>football(c, a, o),
        spot: (c, i, n)=>lines(c, i, n, c.hl * 0.4)
    }
};
