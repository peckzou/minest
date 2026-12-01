import { key } from '../../src/core/grid.js';
import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'ui-playground',
    seed: 11,
    about: 'Flat ground with one Auto block, a house, a tree, stairs and a marble block: the interface tests play here.',
    build (b) {
        b.block('auto', 20, 1, 22);
        b.block('house', 24, 1, 22, {
            color: 1
        });
        b.block('tree', 27, 1, 22);
        b.block('stairs', 22, 1, 25, {
            rot: 0
        });
        b.block('marble', 30, 1, 22);
    },
    cameras: [
        {
            name: 'play',
            yaw: 45,
            pitch: 40,
            zoom: 3,
            target: [
                24,
                1,
                25
            ]
        }
    ],
    expect (plan, _dressing, check) {
        check.equal(plan.world.blocks.size, 5, 'blocks placed');
        check.equal(plan.world.blocks.get(key(20, 1, 22))?.kind, 'auto', 'the Auto block is stored as auto');
        check.kind(24, 1, 22, 'house');
    }
});
