import { scenario } from '../../src/scenario/index.js';
function rows(b, x0) {
    b.path(x0, 9, x0 + 7, 9).path(x0, 15, x0 + 7, 15);
    for(let i = 0; i < 8; i++)b.house(x0 + i, 10, {
        color: i % 8
    }).house(x0 + i, 14, {
        color: (i + 4) % 8
    });
    for (const x of [
        x0,
        x0 + 7
    ])for(let z = 11; z <= 13; z++)b.house(x, z, {
        color: (x + z) % 8
    });
}
export default scenario({
    name: 'U17.drying-green',
    seed: 1717,
    about: 'Grass shut in by the backs of three or more houses, too big for a back yard, unfenced and off every street, is a drying green: washing lines on posts, a basket, sheets bleaching on the grass.',
    build (b) {
        rows(b, 8);
        rows(b, 22);
        for(let x = 23; x <= 28; x++)b.fenceEdge(x, 11, 'N');
    },
    cameras: [
        {
            name: 'green',
            yaw: 30,
            pitch: 48,
            zoom: 5,
            target: [
                11.5,
                1,
                12
            ]
        },
        {
            name: 'close',
            yaw: 20,
            pitch: 30,
            zoom: 8,
            target: [
                11.5,
                1.2,
                12
            ]
        },
        {
            name: 'all',
            yaw: 30,
            pitch: 45,
            zoom: 2.6,
            target: [
                18,
                1,
                12
            ]
        }
    ],
    expect (_plan, dressing, check) {
        const rule = 'U17.drying-green';
        const xz = (p)=>'cell' in p.at ? [
                p.at.cell & 127,
                p.at.cell >> 7 & 127
            ] : [
                -1,
                -1
            ];
        const lines = check.hasProp({
            rule,
            type: 'drying-line'
        }, 4).filter((p)=>p.variant !== 'posts');
        check.ok(lines.length >= 2, 'two lines of washing or more, each with its posts');
        check.ok(lines.every((p)=>xz(p)[0] >= 9 && xz(p)[0] <= 14), 'on the first green only');
        for (const l of lines){
            check.ok(dressing.sockets.some((s)=>s.owner === l.id && s.type === 'activity' && s.name === 'hang-washing'), 'a place to hang the washing');
            check.ok(dressing.sockets.some((s)=>s.type === 'errand' && s.name === `laundry|line|${l.id}` && s.structure !== undefined), 'washing day (L60) knows the line and whose it is');
        }
        check.hasProp({
            rule,
            type: 'basket'
        });
        check.hasProp({
            rule,
            type: 'bleaching-sheet'
        });
        check.ok(!check.props({
            rule
        }).some((p)=>xz(p)[0] >= 22), 'the fenced one is not a drying green');
    }
});
