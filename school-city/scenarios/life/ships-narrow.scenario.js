import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'ships-narrow',
    seed: 4500,
    about: 'Three berths round a basin reached through one narrow channel: ships take turns in the channel.',
    terrain (t) {
        t.flat(1);
        t.water(4, 4, 43, 12);
        t.water(21, 13, 25, 22);
        t.water(10, 23, 36, 33);
    },
    build (b) {
        for(let x = 12; x <= 19; x++)b.block('dock', x, 0, 33);
        for(let x = 27; x <= 34; x++)b.block('dock', x, 0, 33);
        for(let z = 24; z <= 31; z++)b.block('dock', 36, 0, z);
    },
    cameras: [
        {
            name: 'basin',
            yaw: 30,
            pitch: 40,
            zoom: 1.6,
            target: [
                24,
                0,
                20
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        const berths = new Set(check.actors({
            type: 'ship-call'
        }).filter((a)=>a.variant !== 'passing').map((a)=>`${a.params.x},${a.params.z}`));
        check.ok(berths.size >= 3, `three berths share the channel, got ${berths.size}`);
    }
});
