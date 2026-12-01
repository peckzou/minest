import { columnIndex } from '../../src/core/grid.js';
import { MAT } from '../../src/core/world.js';
import { scenario } from '../../src/scenario/index.js';
import { MAT_RIVER } from '../../src/terrain/terrain2.js';
import { digToWater, heightOf, lay, quarters, rect, SEED, shape, stack } from './land.js';
export default scenario({
    name: 'land-river-bridge',
    seed: SEED,
    about: 'A river dug from the sea to the generated river, with a stone bridge; the generated river filled at a causeway.',
    terrain: 'generated',
    terrainGen: 2,
    build (b) {
        digToWater(b, rect(10, 34, 25, 34));
        b.block('arch', 18, 0, 34);
        lay(b, 'path', 18, 30, 18, 33);
        lay(b, 'path', 18, 35, 18, 38);
        stack(b, 'house', 16, 32, 2, 3);
        stack(b, 'house', 20, 36, 1, 5);
        stack(b, 'house', 21, 36, 1, 5);
        shape(b, rect(26, 21, 29, 21), 1);
        lay(b, 'path', 24, 21, 31, 21);
    },
    cameras: quarters([
        20,
        1,
        30
    ], 2.2),
    expect (plan, _dressing, check) {
        const t = plan.terrain;
        for(let x = 11; x <= 25; x++)check.equal(t.height[columnIndex(x, 34)], 0, `dug at x = ${x}`);
        check.equal(t.material[columnIndex(15, 34)], MAT_RIVER, 'the dug channel is river water');
        const banks = [
            12,
            14,
            16,
            18,
            20,
            22
        ].filter((x)=>t.material[columnIndex(x, 33)] === MAT.grass).length;
        check.ok(banks >= 4, `grass banks inland, got ${banks} of 6`);
        check.kind(18, 0, 34, 'arch');
        check.ok(plan.world.terrainEdits !== undefined, 'the edits are in the world');
        void heightOf;
    }
});
