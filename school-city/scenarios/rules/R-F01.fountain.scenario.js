import { key } from '../../src/core/grid.js';
import { scenario } from '../../src/scenario/index.js';
import { FOUNTAIN } from '../../src/style/props.js';
export default scenario({
    name: 'R-F01.fountain',
    seed: 41,
    about: 'Fountain by place: tiered in a square, a well in a courtyard, a birdbath on a garden, otherwise a small basin.',
    build (b) {
        b.plaza(10, 10, 12, 12);
        b.put('fountain', 11, 11);
        b.fenceAround(16, 10, 18, 12, 'wall');
        b.house(16, 10, {
            floors: 1,
            color: 2
        });
        b.put('fountain', 17, 11);
        b.garden(22, 10, 24, 12);
        b.put('fountain', 23, 11);
        b.put('fountain', 28, 11);
        b.plaza(32, 10, 33, 11);
        b.put('fountain', 32, 10);
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 35,
            zoom: 2.9,
            target: [
                21.5,
                1,
                11
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 35,
            zoom: 2.9,
            target: [
                21.5,
                1,
                11
            ]
        },
        {
            name: 'west',
            yaw: 45,
            pitch: 35,
            zoom: 8,
            target: [
                14,
                1,
                11
            ]
        },
        {
            name: 'east',
            yaw: 45,
            pitch: 35,
            zoom: 8,
            target: [
                25.5,
                1,
                11
            ]
        },
        {
            name: 'west-back',
            yaw: 225,
            pitch: 30,
            zoom: 8,
            target: [
                14,
                1,
                11
            ]
        },
        {
            name: 'east-side',
            yaw: 135,
            pitch: 30,
            zoom: 8,
            target: [
                25.5,
                1,
                11
            ]
        }
    ],
    expect (plan, _dressing, check) {
        check.role(11, 1, 11, 'tiered-fountain');
        check.role(17, 1, 11, 'well');
        check.role(23, 1, 11, 'birdbath');
        check.role(28, 1, 11, 'basin');
        check.role(32, 1, 10, 'basin');
        check.equal(check.applied('R-F01.fountain'), 5, 'every fountain has a role');
        check.equal(check.sockets({
            type: 'water-jet',
            at: [
                11,
                1,
                11
            ]
        }).length, 1 + FOUNTAIN.falls, 'jets on the tiered fountain');
        check.equal(check.sockets({
            type: 'water-surface',
            at: [
                11,
                1,
                11
            ]
        }).length, 2, 'pools on the tiered fountain');
        check.hasSocket({
            type: 'water-surface',
            at: [
                17,
                1,
                11
            ]
        });
        check.hasSocket({
            type: 'perch',
            at: [
                23,
                1,
                11
            ]
        });
        check.equal(check.sockets({
            type: 'water-jet',
            at: [
                28,
                1,
                11
            ]
        }).length, 2, 'spouts on the basin');
        check.ok(plan.sockets.some((s)=>s.id === `water-jet@${key(11, 1, 11)}/top`), 'socket ids are type@cell/name');
        check.floorStructure(11, 1, 11);
        check.floorStructure(23, 1, 11);
    }
});
