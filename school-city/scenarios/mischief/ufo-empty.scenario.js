import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'ufo-empty',
    seed: 11,
    about: 'An empty street and square: nobody lives here, so a UFO called here finds nobody.',
    build (b) {
        b.path(8, 14, 20, 14);
        b.plaza(12, 10, 16, 13);
        b.put('tree', 9, 12);
        b.put('tree', 18, 12);
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 32,
            zoom: 4,
            target: [
                14,
                2,
                13
            ]
        }
    ],
    expect (_plan, dressing, check) {
        check.equal(dressing.actors.filter((a)=>a.type === 'resident').length, 0, 'residents');
    }
});
