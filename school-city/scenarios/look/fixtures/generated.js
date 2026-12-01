import { scenario } from '../../../src/scenario/index.js';
import { LOOK_SEED } from './index.js';
export function generatedScenario(n) {
    return scenario({
        name: n === 1 ? 'look-generated' : `look-generated-${n}`,
        seed: LOOK_SEED + 2 + n,
        about: `The generated island for look seed ${n}, with its starting trees, from four sides.`,
        terrain: 'generated',
        terrainGen: 1,
        startingTrees: true,
        build () {},
        cameras: [
            {
                name: 'sw',
                yaw: 45,
                pitch: 35,
                zoom: 1.25,
                target: [
                    24,
                    1,
                    24
                ]
            },
            {
                name: 'se',
                yaw: 135,
                pitch: 35,
                zoom: 1.25,
                target: [
                    24,
                    1,
                    24
                ]
            },
            {
                name: 'ne',
                yaw: 225,
                pitch: 35,
                zoom: 1.25,
                target: [
                    24,
                    1,
                    24
                ]
            },
            {
                name: 'nw',
                yaw: 315,
                pitch: 35,
                zoom: 1.25,
                target: [
                    24,
                    1,
                    24
                ]
            },
            {
                name: 'close',
                yaw: 60,
                pitch: 28,
                zoom: 3.2,
                target: [
                    24,
                    2,
                    24
                ]
            },
            {
                name: 'dusk',
                yaw: 45,
                pitch: 35,
                zoom: 1.25,
                target: [
                    24,
                    1,
                    24
                ],
                time: 'dusk'
            },
            {
                name: 'night',
                yaw: 225,
                pitch: 35,
                zoom: 1.25,
                target: [
                    24,
                    1,
                    24
                ],
                time: 'night'
            }
        ]
    });
}
