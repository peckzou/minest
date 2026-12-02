import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'J20-F.fence-footing',
    seed: 2026,
    about: 'Fence edge pieces with nothing flat on either side (round a pitched roof) are left out; on a roof terrace and on the ground they stand.',
    build (b) {
        b.house(10, 10, {
            w: 3,
            d: 3,
            color: 4
        });
        b.fenceAround(10, 10, 12, 12);
        b.house(18, 10, {
            w: 2,
            d: 2,
            color: 1
        });
        b.garden(18, 10, 19, 11);
        b.fenceAround(18, 10, 19, 11);
        b.fenceAround(24, 10, 26, 12);
        b.house(10, 18, {
            w: 3,
            d: 3,
            color: 2
        });
        b.fenceAround(10, 18, 12, 20, 'wall');
        b.fenceAround(24, 18, 26, 20, 'wall');
    },
    cameras: [
        {
            name: 'all',
            yaw: 45,
            pitch: 34,
            zoom: 4.5,
            target: [
                18,
                1.4,
                11
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 34,
            zoom: 4.5,
            target: [
                18,
                1.4,
                11
            ]
        },
        {
            name: 'walls',
            yaw: 45,
            pitch: 34,
            zoom: 4.5,
            target: [
                18,
                1.4,
                19
            ]
        }
    ],
    expect (plan, _dressing, check) {
        const bare = plan.features.filter((f)=>f.type === 'run-bare');
        const at = (x, z)=>bare.filter((f)=>{
                const c = Math.floor(f.edge / 2);
                return (c & 255) >= x - 1 && (c & 255) <= x + 3 && (c >> 8 & 255) >= z - 1 && (c >> 8 & 255) <= z + 3;
            }).length;
        check.equal(at(10, 10), 12, 'every piece round the pitched roof is bare');
        check.equal(at(18, 10), 0, 'the roof terrace keeps its railing');
        check.equal(at(24, 10), 0, 'the plot on the ground keeps its fence');
        check.equal(at(10, 18), 12, 'every low-wall piece round the pitched roof is bare');
        check.equal(at(24, 18), 0, 'the plot on the ground keeps its low wall');
    }
});
