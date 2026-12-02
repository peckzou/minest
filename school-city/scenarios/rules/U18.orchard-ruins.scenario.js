import { scenario } from '../../src/scenario/index.js';
import { packRuin } from '../../src/world/damage.js';
const ROWS = [
    0,
    packRuin({
        stage: 3,
        cause: 'fire'
    }),
    packRuin({
        stage: 3,
        cause: 'blast'
    }),
    packRuin({
        stage: 2,
        cause: 'fire'
    }),
    packRuin({
        stage: 3,
        cause: 'blast',
        mending: true,
        progress: 8
    }),
    packRuin({
        stage: 1,
        cause: 'fire'
    })
];
export default scenario({
    name: 'U18.orchard-ruins',
    seed: 1818,
    about: 'An orchard with a row of trees in each damage state: a ladder whose tree is a stump, bare or regrowing lies on the grass, and nobody picks from it.',
    build (b) {
        ROWS.forEach((ruin, i)=>{
            const z = 10 + i * 2;
            for(let x = 10; x <= 20; x += 2){
                b.put('tree', x, z);
                if (ruin) b.edit({
                    type: 'setRuin',
                    cell: b.cell(x, 1, z),
                    ruin
                });
            }
        });
    },
    cameras: [
        {
            name: 'rows',
            yaw: 35,
            pitch: 36,
            zoom: 3.2,
            target: [
                15,
                1,
                15
            ]
        },
        {
            name: 'burnt',
            yaw: 30,
            pitch: 30,
            zoom: 6.5,
            target: [
                15,
                1,
                12.5
            ]
        },
        {
            name: 'bare',
            yaw: 210,
            pitch: 30,
            zoom: 6.5,
            target: [
                15,
                1,
                17
            ]
        },
        {
            name: 'standing-winter',
            yaw: 300,
            pitch: 28,
            zoom: 8,
            target: [
                15,
                1,
                20
            ],
            season: 'winter'
        },
        {
            name: 'standing-winter-east',
            yaw: 120,
            pitch: 28,
            zoom: 8,
            target: [
                15,
                1,
                20
            ],
            season: 'winter'
        },
        {
            name: 'fork-winter',
            yaw: 200,
            pitch: 22,
            zoom: 20,
            target: [
                15.6,
                1.3,
                20.4
            ],
            season: 'winter'
        },
        {
            name: 'fork-summer',
            yaw: 200,
            pitch: 22,
            zoom: 20,
            target: [
                15.6,
                1.3,
                20.4
            ]
        },
        {
            name: 'fallen-close',
            yaw: 30,
            pitch: 30,
            zoom: 16,
            target: [
                13,
                1,
                12
            ]
        }
    ],
    expect (_plan, dressing, check) {
        const rule = 'U18.orchard';
        const ladders = check.hasProp({
            rule,
            type: 'ladder'
        });
        const down = (p)=>!!p.params?.fallen;
        const treeRow = (p)=>{
            if (!('cell' in p.at) || p.at.face === undefined) return -1;
            const z = p.at.cell >> 8 & 255;
            return p.at.face === 0 ? z + 1 : p.at.face === 2 ? z - 1 : z;
        };
        const fallen = ladders.filter(down);
        check.ok(fallen.length > 0, 'a ladder whose tree is destroyed lies on the grass');
        for (const p of fallen)check.ok(!dressing.sockets.some((s)=>s.owner === p.id), 'nobody picks from a fallen ladder');
        for (const p of ladders){
            const row = treeRow(p);
            const destroyed = row >= 12 && row <= 18;
            check.ok(down(p) === destroyed, `${p.id}: ${destroyed ? 'its tree is destroyed, it lies down' : 'its tree is whole, it stands'}`);
        }
    }
});
