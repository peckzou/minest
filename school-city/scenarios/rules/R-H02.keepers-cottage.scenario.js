import { scenario } from '../../src/scenario/index.js';
import { personalityOf } from '../../src/style/houses.js';
import { PALETTE, RAMPS } from '../../src/style/palette.js';
import { houseDressing } from '../houses/standins.js';
export default scenario({
    name: 'R-H02.keepers-cottage',
    seed: 5102,
    rules: houseDressing,
    terrain (t) {
        t.rect(4, 4, 43, 16, 1);
    },
    build (b) {
        b.stack('lighthouse', 12, 14, {
            floors: 5
        });
        b.house(10, 14, {
            w: 2,
            color: 4
        });
        b.stack('lighthouse', 20, 14, {
            floors: 4
        });
        b.house(21, 14, {
            floors: 2,
            color: 0
        });
        b.house(15, 14, {
            color: 4
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 30,
            zoom: 5.5,
            target: [
                16,
                2.5,
                14
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 30,
            zoom: 5.5,
            target: [
                16,
                2.5,
                14
            ]
        }
    ],
    expect (plan, _dressing, check) {
        check.role(10, 1, 14, 'keepers-cottage');
        check.hasTag(10, 1, 14, 'white-walls');
        check.role(21, 1, 14, 'keepers-cottage');
        check.role(15, 1, 14, 'cottage');
        check.equal(check.applied('R-H02.keepers-cottage'), 2, "keeper's cottages");
        const s = check.structure(10, 1, 14);
        const p = personalityOf(s.seed, s.color, plan.roles.get(s.id).role, s.cells.length);
        check.equal(p.roofColor, RAMPS.roof[0], 'roof colour');
        check.equal(p.trim, PALETTE.red, 'trim colour');
    }
});
