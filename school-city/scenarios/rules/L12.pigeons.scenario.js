import { keyX, keyY, keyZ } from '../../src/core/grid.js';
import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'L12.pigeons',
    seed: 1203,
    about: 'Four plazas of 24, 9, 2 and 40 cells: flocks of 8, 3, 0 and 12 pigeons; a birdbath to perch on.',
    build (b) {
        b.plaza(20, 20, 25, 23);
        b.put('fountain', 23, 22);
        b.garden(26, 21);
        b.put('fountain', 26, 21);
        b.plaza(30, 20, 32, 22);
        b.plaza(35, 21, 36, 21);
        b.plaza(20, 27, 27, 31);
        b.house(21, 18, {
            floors: 2,
            w: 2,
            color: 1
        });
        b.house(24, 18, {
            floors: 1,
            color: 5
        });
        b.house(31, 18, {
            floors: 2,
            color: 3
        });
    },
    cameras: [
        {
            name: 'square',
            yaw: 45,
            pitch: 34,
            zoom: 6,
            target: [
                23,
                1,
                22
            ]
        },
        {
            name: 'all',
            yaw: 45,
            pitch: 36,
            zoom: 2.8,
            target: [
                27,
                1,
                25
            ]
        },
        {
            name: 'square-back',
            yaw: 215,
            pitch: 40,
            zoom: 6,
            target: [
                23,
                1,
                22
            ]
        },
        {
            name: 'dusk',
            yaw: 45,
            pitch: 34,
            zoom: 6,
            target: [
                23,
                1,
                22
            ],
            time: 'dusk'
        }
    ],
    expect (plan, _dressing, check) {
        const flockOf = (x, z)=>{
            const plaza = check.floorStructure(x, 1, z);
            return check.actors({
                type: 'pigeon',
                rule: 'L12.pigeons'
            }).filter((p)=>p.params.plaza === plaza.id);
        };
        check.equal(flockOf(20, 20).length, 8, 'the square: 24 cells ÷ 3');
        check.equal(flockOf(30, 20).length, 3, 'the court: 9 cells ÷ 3');
        check.equal(flockOf(35, 21).length, 0, 'the step: 2 cells ÷ 3');
        check.equal(flockOf(20, 27).length, 12, 'the parade: 40 cells ÷ 3, capped at 12');
        check.equal(check.actors({
            type: 'pigeon'
        }).length, 23, 'pigeons in town');
        const places = new Set();
        for (const p of check.actors({
            type: 'pigeon'
        })){
            const at = p.at;
            const where = `(${keyX(at.cell)}, ${keyY(at.cell)}, ${keyZ(at.cell)})`;
            check.ok(plan.world.floors.get(at.cell) === 'plaza', `a pigeon stands on plaza, at ${where}`);
            check.ok(!plan.kinds.has(at.cell), `never in a cell with something standing in it, at ${where}`);
            check.ok(!places.has(`${at.cell}:${at.pos}`), `one pigeon to a slot, at ${where}`);
            places.add(`${at.cell}:${at.pos}`);
        }
        check.noActor({
            type: 'pigeon',
            at: [
                23,
                1,
                22
            ]
        });
        for (const p of flockOf(20, 20)){
            const { spot } = p.params;
            const at = p.at.cell;
            check.ok(Math.abs(keyX(at) - keyX(spot)) <= 3 && Math.abs(keyZ(at) - keyZ(spot)) <= 3, 'the square\'s flock feeds round one spot');
        }
        const perched = flockOf(20, 20).filter((p)=>p.params.perch);
        check.equal(perched.length, 1, 'one pigeon has the birdbath');
        check.ok(plan.sockets.some((s)=>s.id === perched[0].params.perch && s.type === 'perch' && keyX(s.cell) === 26), 'its perch is the birdbath at (26, 21)');
    }
});
