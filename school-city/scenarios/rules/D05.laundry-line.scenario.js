import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'D05.laundry-line',
    seed: 5105,
    about: 'Laundry between two different houses facing each other across 1 to 3 cells; never over a plaza, never across more than 3 cells, never within one house.',
    build (b) {
        b.house(8, 10, {
            w: 6,
            floors: 3,
            color: 0
        });
        b.house(8, 12, {
            w: 6,
            floors: 3,
            color: 2
        });
        b.path(7, 11, 14, 11);
        b.house(18, 9, {
            floors: 2,
            color: 4
        });
        b.house(18, 13, {
            floors: 2,
            color: 3
        });
        b.house(22, 10, {
            color: 6
        });
        b.house(22, 12, {
            color: 1
        });
        b.house(10, 18, {
            floors: 2,
            color: 3
        });
        b.house(10, 20, {
            floors: 2,
            color: 5
        });
        b.block('stairs', 10, 1, 19, {
            rot: 1
        });
        b.house(26, 9, {
            floors: 2,
            color: 5
        });
        b.house(26, 14, {
            floors: 2,
            color: 0
        });
        b.house(30, 10, {
            floors: 2,
            color: 2
        });
        b.house(30, 12, {
            floors: 2,
            color: 4
        });
        b.plaza(30, 11, 30, 11);
        b.house(37, 10, {
            floors: 2,
            color: 7
        });
        b.house(38, 10, {
            d: 3,
            floors: 2,
            color: 7
        });
        b.house(37, 12, {
            floors: 2,
            color: 7
        });
    },
    cameras: [
        {
            name: 'alley',
            yaw: 100,
            pitch: 30,
            zoom: 5.5,
            target: [
                11,
                2,
                11
            ]
        },
        {
            name: 'alley-east',
            yaw: 280,
            pitch: 34,
            zoom: 5.5,
            target: [
                11,
                2,
                11
            ]
        },
        {
            name: 'pairs',
            yaw: 60,
            pitch: 32,
            zoom: 4.2,
            target: [
                21.5,
                1.5,
                11
            ]
        },
        {
            name: 'pairs-back',
            yaw: 240,
            pitch: 32,
            zoom: 4.2,
            target: [
                21.5,
                1.5,
                11
            ]
        },
        {
            name: 'close',
            yaw: 70,
            pitch: 24,
            zoom: 10,
            target: [
                20,
                1.8,
                11.2
            ]
        },
        {
            name: 'dusk',
            yaw: 100,
            pitch: 30,
            zoom: 5.5,
            target: [
                11,
                2,
                11
            ],
            time: 'dusk'
        }
    ],
    expect (_plan, dressing, check) {
        const lines = dressing.props.filter((p)=>p.type === 'laundry-line');
        const cellOf = (id)=>{
            const cell = Number(id.split('@')[1].split(':')[0]);
            return [
                cell & 127,
                cell >> 14,
                cell >> 7 & 127
            ];
        };
        const at = lines.map((p)=>cellOf(p.id));
        const alley = at.filter(([x])=>x >= 8 && x <= 13);
        check.ok(alley.length >= 3, `the alley has laundry (${alley.length} lines)`);
        for (const [, y] of alley)check.ok(y >= 2, 'alley laundry hangs above the ground storey');
        for(let x = 8; x <= 11; x++)check.ok(alley.filter(([ax])=>ax >= x && ax <= x + 2).length <= 2, `at most 2 lines in the three cells from x = ${x}`);
        check.ok(at.some(([x, y])=>x === 18 && y === 2), 'a line across the three-cell gap, on the upper storey');
        check.ok(!at.some(([x])=>x === 22), 'no line across the lane between the two cottages');
        check.ok(!at.some(([x, , z])=>x === 10 && z === 18), 'no line over the top of a stair');
        check.ok(!at.some(([x])=>x === 26), 'none across four cells');
        check.ok(!at.some(([x])=>x === 30), 'none over a plaza');
        check.ok(!at.some(([x])=>x >= 34), 'none between two wings of one house');
        for (const [x, y] of at)check.ok(y >= 2 || x < 0, 'every line is above the ground storey');
        check.equal(dressing.sockets.filter((s)=>s.type === 'line-anchor').length, lines.length * 2, 'line anchors');
        for (const p of lines){
            const n = p.params.garments;
            check.ok(n >= 3 && n <= 6, '3 to 6 garments');
            check.ok(dressing.sockets.some((s)=>s.owner === p.id && s.type === 'perch'), 'a line is a perch');
        }
    }
});
