import { scenario } from '../../src/scenario/index.js';
import './fixtures/index.js';
import { DODONT_SEED } from './fixtures/dodont.gen.js';
export default scenario({
    name: 'look-dodont',
    seed: DODONT_SEED,
    about: 'Do and don\'t pairs for the art guide.',
    build () {},
    cameras: [
        {
            name: 'day',
            yaw: 22,
            pitch: 36,
            zoom: 4.2,
            target: [
                22.9,
                1.4,
                23.6
            ]
        },
        {
            name: 'night',
            yaw: 22,
            pitch: 36,
            zoom: 4.2,
            target: [
                22.9,
                1.4,
                23.6
            ],
            time: 'night'
        }
    ]
});
