import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'bikes',
    seed: 72,
    about: 'A long street of cottages, bikes by the doors, and a square at the far end.',
    terrain (t) {
        t.flat(1);
    },
    build (b) {
        b.path(5, 20, 35, 20);
        for(let i = 0; i < 8; i++){
            b.house(6 + i * 4, 17, {
                floors: 1 + i % 2,
                w: 2,
                d: 2,
                color: i
            });
            b.house(6 + i * 4, 22, {
                floors: 1 + (i + 1) % 2,
                w: 2,
                d: 2,
                color: (i + 3) % 8
            });
            b.path(7 + i * 4, 19, 7 + i * 4, 19).path(7 + i * 4, 21, 7 + i * 4, 21);
        }
        b.plaza(36, 16, 42, 24);
    },
    cameras: [
        {
            name: 'overview',
            yaw: 45,
            pitch: 35,
            zoom: 1.6,
            target: [
                24,
                1,
                24
            ]
        },
        {
            name: 'street',
            yaw: 30,
            pitch: 34,
            zoom: 3.4,
            target: [
                24,
                1,
                20
            ]
        }
    ],
    expect (_plan, dressing, check) {
        const bikes = dressing.props.filter((p)=>p.type === 'door-bike');
        check.ok(bikes.length >= 4, `bikes by the doors (${bikes.length})`);
    }
});
