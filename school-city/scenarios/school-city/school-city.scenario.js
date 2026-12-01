import { columnIndex } from '../../src/core/grid.js';
import { scenario } from '../../src/scenario/index.js';
const SHIFT_X = 20;
const SHIFT_Z = 16;
const AT = {
    plaza: [
        0,
        1,
        0,
        1
    ],
    path: [
        0,
        1,
        0,
        1
    ],
    garden: [
        0,
        1,
        0,
        1
    ],
    fenceAround: [
        0,
        1,
        0,
        1
    ],
    put: [
        null,
        0,
        1
    ],
    house: [
        0,
        1
    ],
    tower: [
        0,
        1
    ],
    auto: [
        0,
        1
    ]
};
export default scenario({
    name: 'school-city',
    seed: 100,
    terrain: 'generated',
    terrainGen: 2,
    about: 'The School City: universities, a high school, a primary school, a kindergarten, a chapel and a lighthouse on one island.',
    build (builder) {
        const mounds = [];
        for(let z = SHIFT_Z + 6; z <= SHIFT_Z + 34; z++){
            for(let x = SHIFT_X + 8; x <= SHIFT_X + 42; x++)if (builder.ground(x, z) > 1) mounds.push(columnIndex(x, z));
        }
        if (mounds.length > 0) builder.edit({
            type: 'land',
            up: [],
            down: mounds
        }, 'level');
        const b = shifted(builder);
        b.plaza(19, 18, 23, 22);
        b.path(11, 20, 18, 20).path(24, 20, 37, 20);
        b.path(21, 9, 21, 17).path(21, 23, 21, 30);
        b.path(12, 16, 20, 16).path(22, 16, 31, 16);
        b.put('fountain', 21, 20);
        b.house(13, 11, {
            w: 3,
            d: 3,
            floors: 3,
            color: 0
        });
        b.house(17, 11, {
            w: 3,
            d: 3,
            floors: 4,
            color: 6
        });
        b.house(24, 11, {
            w: 3,
            d: 3,
            floors: 3,
            color: 2
        });
        b.house(28, 11, {
            w: 3,
            d: 3,
            floors: 4,
            color: 5
        });
        b.tower(21, 13, {
            floors: 5
        });
        b.tower(31, 14, {
            floors: 5
        });
        b.put('arch', 21, 16);
        for (const [x, z] of [
            [
                12,
                14
            ],
            [
                16,
                14
            ],
            [
                19,
                14
            ],
            [
                23,
                14
            ],
            [
                27,
                14
            ],
            [
                24,
                9
            ],
            [
                28,
                9
            ]
        ])b.put('tree', x, z);
        b.garden(13, 14, 15, 15);
        b.garden(25, 14, 26, 15);
        b.house(12, 18, {
            w: 2,
            d: 2,
            floors: 2,
            color: 1
        });
        b.house(15, 18, {
            w: 2,
            d: 2,
            floors: 2,
            color: 3
        });
        b.house(25, 18, {
            w: 2,
            d: 2,
            floors: 2,
            color: 7
        });
        b.house(28, 18, {
            w: 2,
            d: 2,
            floors: 2,
            color: 4
        });
        b.house(31, 18, {
            w: 2,
            d: 1,
            floors: 2,
            color: 0
        });
        b.house(13, 21, {
            w: 1,
            d: 2,
            floors: 1,
            color: 3
        });
        b.fenceAround(12, 21, 14, 25);
        b.put('tree', 16, 23).put('tree', 16, 25);
        b.house(18, 21, {
            w: 2,
            d: 2,
            floors: 1,
            color: 2
        });
        b.fenceAround(17, 21, 19, 25);
        b.house(24, 21, {
            w: 3,
            d: 2,
            floors: 2,
            color: 5
        });
        b.fenceAround(23, 21, 28, 26);
        b.house(24, 28, {
            w: 3,
            d: 2,
            floors: 2,
            color: 6
        });
        b.tower(27, 28, {
            floors: 4
        });
        builder.auto(62, 38, {
            floors: 5
        });
        b.path(11, 28, 20, 28);
        b.house(12, 29, {
            w: 2,
            d: 2,
            floors: 2,
            color: 1
        });
        b.house(15, 29, {
            w: 2,
            d: 2,
            floors: 2,
            color: 4
        });
        b.house(18, 29, {
            w: 2,
            d: 2,
            floors: 1,
            color: 7
        });
        b.put('tree', 12, 26).put('tree', 14, 27);
    },
    cameras: [
        {
            name: 'town',
            yaw: 45,
            pitch: 36,
            zoom: 2.4,
            target: [
                23 + SHIFT_X,
                1,
                20 + SHIFT_Z
            ]
        },
        {
            name: 'campus',
            yaw: 35,
            pitch: 30,
            zoom: 4.2,
            target: [
                21 + SHIFT_X,
                2,
                13 + SHIFT_Z
            ]
        },
        {
            name: 'schools',
            yaw: 40,
            pitch: 34,
            zoom: 4.2,
            target: [
                21 + SHIFT_X,
                1,
                23 + SHIFT_Z
            ]
        }
    ],
    expect (plan, _dressing, check) {
        const roles = (r)=>[
                ...plan.roles.values()
            ].filter((v)=>v.role === r).length;
        check.equal(roles('university') >= 4, true, 'four campus buildings');
        check.equal(roles('high-school'), 1, 'one high school');
        check.equal(roles('primary-school'), 1, 'one primary school');
        check.equal(roles('kindergarten'), 1, 'one kindergarten');
        check.equal(roles('chapel') >= 1, true, 'a chapel');
    }
});
function shifted(b) {
    const proxy = new Proxy(b, {
        get (target, name, receiver) {
            const value = Reflect.get(target, name, receiver);
            const where = typeof name === 'string' ? AT[name] : undefined;
            if (typeof value !== 'function' || !where) return typeof value === 'function' ? value.bind(target) : value;
            return (...args)=>{
                const moved = args.map((a, i)=>where[i] === 0 ? a + SHIFT_X : where[i] === 1 ? a + SHIFT_Z : a);
                value.apply(target, moved);
                return proxy;
            };
        }
    });
    return proxy;
}
