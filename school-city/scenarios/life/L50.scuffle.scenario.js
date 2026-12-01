import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'L50.scuffle',
    seed: 50,
    about: 'A busy two-wide high street into a square with an inn: walkers bump into each other here.',
    terrain (t) {
        t.flat(1);
    },
    build (b) {
        b.path(8, 20, 30, 21);
        for(let i = 0; i < 7; i++){
            b.house(8 + i * 3, 18, {
                floors: 2,
                w: 2,
                d: 1,
                color: i
            });
            b.house(8 + i * 3, 23, {
                floors: 2,
                w: 2,
                d: 1,
                color: (i + 3) % 8
            });
            b.path(10 + i * 3, 18, 10 + i * 3, 19).path(10 + i * 3, 22, 10 + i * 3, 23);
        }
        b.plaza(31, 17, 36, 24);
        b.put('fountain', 34, 20);
        b.house(37, 19, {
            floors: 2,
            w: 2,
            d: 3,
            color: 2
        });
    },
    cameras: [
        {
            name: 'street',
            yaw: 45,
            pitch: 34,
            zoom: 3.2,
            target: [
                22,
                1,
                21
            ]
        },
        {
            name: 'close',
            yaw: 30,
            pitch: 30,
            zoom: 7,
            target: [
                20,
                1,
                21
            ]
        }
    ],
    expect (_plan, dressing, check) {
        check.hasActor({
            type: 'resident'
        }, 20);
        check.ok(dressing.nav.nodes.filter((n)=>n.surface === 'path').length >= 40, 'a long two-wide street');
    }
});
