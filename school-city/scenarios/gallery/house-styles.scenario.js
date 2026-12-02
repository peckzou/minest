import { key } from '../../src/core/grid.js';
import { structureStyle } from '../../src/resolve/structures.js';
import { scenario } from '../../src/scenario/index.js';
import { HOUSE_STYLES } from '../../src/style/houses.js';
const X0 = 6;
const STEP_X = 6;
const Z0 = 6;
const STEP_Z = 4;
export default scenario({
    name: 'gallery.house-styles',
    seed: 1119,
    about: 'Six house styles × eight wall colours, as cottages and two-storey houses.',
    terrain (t) {
        t.rect(3, 3, 44, 40, 1);
    },
    build (b) {
        const place = (x, y, z, color, style)=>{
            const from = y > 1 ? key(x, y - 1, z) : null;
            b.edit({
                type: 'placeBlock',
                cell: key(x, y, z),
                kind: 'house',
                color,
                from,
                style
            }, `style ${style} at (${x}, ${y}, ${z})`);
        };
        for(let c = 0; c < 8; c++){
            const z = Z0 + c * STEP_Z;
            b.path(X0 - 2, z + 1, X0 + STEP_X * HOUSE_STYLES.length, z + 1);
            HOUSE_STYLES.forEach((_, i)=>{
                const style = i + 1;
                const x = X0 + i * STEP_X;
                place(x, 1, z, c, style);
                place(x + 2, 1, z, c, style);
                place(x + 3, 1, z, c, style);
                place(x + 2, 2, z, c, style);
                place(x + 3, 2, z, c, style);
            });
        }
    },
    cameras: [
        {
            name: 'all',
            yaw: 45,
            pitch: 34,
            zoom: 1.7,
            target: [
                23,
                1.5,
                21
            ]
        },
        {
            name: 'rows-0-1',
            yaw: 45,
            pitch: 32,
            zoom: 3.6,
            target: [
                23,
                1.5,
                8
            ]
        },
        {
            name: 'rows-2-3',
            yaw: 45,
            pitch: 32,
            zoom: 3.6,
            target: [
                23,
                1.5,
                16
            ]
        },
        {
            name: 'rows-4-5',
            yaw: 45,
            pitch: 32,
            zoom: 3.6,
            target: [
                23,
                1.5,
                24
            ]
        },
        {
            name: 'rows-6-7',
            yaw: 45,
            pitch: 32,
            zoom: 3.6,
            target: [
                23,
                1.5,
                32
            ]
        },
        {
            name: 'close',
            yaw: 40,
            pitch: 28,
            zoom: 7,
            target: [
                15,
                1.5,
                10
            ]
        }
    ],
    expect (plan, _dressing, check) {
        const houses = [
            ...plan.structures.values()
        ].filter((s)=>s.kind === 'house');
        check.equal(houses.length, 8 * HOUSE_STYLES.length * 2, 'one cottage and one two-storey house per style and colour');
        for (const s of houses){
            const x = s.cells.reduce((m, c)=>Math.min(m, c & 255), 99);
            const want = Math.floor((x - X0) / STEP_X) + 1;
            check.equal(structureStyle(plan.world, s), want, `house ${s.id} has style ${want}`);
        }
    }
});
