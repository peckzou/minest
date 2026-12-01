import { scenario } from '../../src/scenario/index.js';
import { grownTown } from '../core/grown-town.js';
const town = grownTown('harbour', 2, 2, 'harbour');
export default scenario({
    ...town,
    name: 'raid-landing',
    about: 'A grown harbour town to raid: the landing longship runs up the beach on its west shore (the Raid tool, or the sequence verb raidland).',
    cameras: [
        town.cameras[0],
        {
            name: 'beach',
            yaw: 45,
            pitch: 35,
            zoom: 5,
            target: [
                13,
                1,
                33
            ]
        }
    ]
});
