import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'U08.nooks',
    seed: 8808,
    about: 'An empty cell beside a stair or grand steps, or under a deck, shut in on two or more sides, holds crates, barrels, a cat on a crate, a cart, a wall fountain or a kiosk; stair feet, doorways and paths stay clear.',
    build (b) {
        b.plaza(8, 9, 17, 16);
        b.fill('marble', 10, 11, 13, 13, {
            floors: 1
        });
        b.block('stairs', 14, 1, 12, {
            rot: 3
        });
        b.block('stairs', 11, 1, 14, {
            rot: 0
        });
        b.stack('marble', 21, 12, {
            floors: 2
        }).stack('marble', 25, 12, {
            floors: 2
        });
        for(let x = 22; x <= 24; x++)b.block('arch', x, 2, 12);
        b.path(23, 9, 23, 15);
        b.stack('marble', 29, 11, {
            floors: 1
        }).stack('marble', 30, 10, {
            floors: 1
        });
        b.block('house', 30, 2, 11, {
            color: 2
        });
        b.block('stairs', 34, 1, 12, {
            rot: 1
        });
    },
    cameras: [
        {
            name: 'all',
            yaw: 45,
            pitch: 36,
            zoom: 2.7,
            target: [
                21,
                1,
                12
            ]
        },
        {
            name: 'all-back',
            yaw: 225,
            pitch: 36,
            zoom: 2.7,
            target: [
                21,
                1,
                12
            ]
        },
        {
            name: 'terrace',
            yaw: 45,
            pitch: 32,
            zoom: 6.5,
            target: [
                12.5,
                1.4,
                12.5
            ]
        },
        {
            name: 'terrace-nw',
            yaw: 225,
            pitch: 32,
            zoom: 6.5,
            target: [
                12.5,
                1.4,
                12.5
            ]
        },
        {
            name: 'terrace-ne',
            yaw: 315,
            pitch: 32,
            zoom: 6.5,
            target: [
                12.5,
                1.4,
                12.5
            ]
        },
        {
            name: 'bridge',
            yaw: 30,
            pitch: 26,
            zoom: 7,
            target: [
                23,
                1.4,
                12.5
            ]
        },
        {
            name: 'posts',
            yaw: 60,
            pitch: 28,
            zoom: 8,
            target: [
                30,
                1.4,
                11.5
            ]
        }
    ],
    expect (_plan, dressing, check) {
        const mine = dressing.props.filter((p)=>p.rule === 'U08.nooks');
        const at = (x, z)=>mine.find((p)=>'cell' in p.at && (p.at.cell & 255) === x && (p.at.cell >> 8 & 255) === z);
        const what = (p)=>p ? `${p.type}/${p.variant ?? ''}` : 'nothing';
        check.ok(at(14, 11) && at(14, 13), `both corners beside the east stair are used (${what(at(14, 11))}, ${what(at(14, 13))})`);
        check.ok(at(10, 14) && at(12, 14), 'both corners beside the south stair are used');
        for (const p of mine){
            if (!('cell' in p.at)) continue;
            for (const q of mine){
                if (p === q || !('cell' in q.at)) continue;
                const near = Math.abs((p.at.cell & 255) - (q.at.cell & 255)) + Math.abs((p.at.cell >> 8 & 255) - (q.at.cell >> 8 & 255)) === 1;
                check.ok(!near || what(p) !== what(q), `two ${what(p)} side by side`);
            }
        }
        check.ok(!at(15, 12) && !at(11, 15) && !at(33, 12), 'the foot of every stair is clear');
        check.ok(at(22, 12) && at(24, 12), 'the ground under the ends of the bridge is used');
        check.ok(!at(23, 12), 'the path under the bridge is clear');
        check.ok(at(30, 11), 'the space under the house on posts is used');
        check.ok(!at(34, 11) && !at(34, 13) && !at(35, 12), 'a stair alone on the grass has no nook');
        check.ok(!at(9, 10) && !at(16, 15) && !at(20, 20), 'open ground is not a nook');
        check.ok(mine.length <= 12, `restraint: ${mine.length} nooks`);
    }
});
