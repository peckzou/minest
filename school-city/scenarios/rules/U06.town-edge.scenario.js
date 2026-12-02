import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'U06.town-edge',
    seed: 6606,
    about: 'A dead end facing wild grass frays into a dirt trail with a signpost; a long straight street with a verge gets a row of small trees; rear walls on the edge of town get woodpiles and vegetable plots.',
    build (b) {
        b.path(9, 20, 30, 20);
        b.fenceEdge(9, 20, 'W');
        b.path(14, 21, 14, 24);
        b.put('marble', 14, 25);
        b.path(26, 17, 26, 19);
        for(let i = 0; i < 9; i++)if (i !== 2) b.house(11 + i * 2, 21, {
            floors: 1 + i % 2,
            color: i % 8
        });
        b.house(20, 14, {
            w: 2,
            color: 3
        });
    },
    cameras: [
        {
            name: 'village',
            yaw: 45,
            pitch: 36,
            zoom: 2.7,
            target: [
                21,
                1,
                20
            ]
        },
        {
            name: 'village-back',
            yaw: 225,
            pitch: 36,
            zoom: 2.7,
            target: [
                21,
                1,
                20
            ]
        },
        {
            name: 'trail',
            yaw: 30,
            pitch: 30,
            zoom: 7,
            target: [
                31.5,
                1.1,
                20
            ]
        },
        {
            name: 'trail-back',
            yaw: 210,
            pitch: 30,
            zoom: 7,
            target: [
                31.5,
                1.1,
                20
            ]
        },
        {
            name: 'trees',
            yaw: 45,
            pitch: 30,
            zoom: 5.5,
            target: [
                18,
                1.3,
                19.5
            ]
        },
        {
            name: 'backs',
            yaw: 200,
            pitch: 30,
            zoom: 5.5,
            target: [
                19,
                1.3,
                22.5
            ]
        },
        {
            name: 'dusk',
            yaw: 30,
            pitch: 30,
            zoom: 7,
            target: [
                31.5,
                1.1,
                20
            ],
            time: 'dusk'
        }
    ],
    expect (_plan, dressing, check) {
        const at = (p)=>'cell' in p.at ? [
                p.at.cell & 255,
                p.at.cell >> 8 & 255
            ] : [
                -1,
                -1
            ];
        const trails = dressing.props.filter((p)=>p.type === 'dirt-trail');
        const trail = trails.filter((p)=>at(p)[1] === 20);
        check.ok(trail.length === 2 || trail.length === 3, `a trail of two or three cells (${trail.length})`);
        for (const p of trail)check.ok(at(p)[0] >= 31 && at(p)[0] <= 33, 'the trail runs on east from the street end');
        const north = trails.filter((p)=>at(p)[0] === 26);
        check.ok(north.length >= 2 && north.every((p)=>at(p)[1] <= 16), 'the side street frays north');
        check.equal(trails.length, trail.length + north.length, 'no other trails');
        check.equal(dressing.props.filter((p)=>p.type === 'signpost').length, 2, 'a signpost at each frayed end');
        check.hasProp({
            type: 'signpost',
            at: [
                30,
                1,
                20
            ]
        });
        const lamp = dressing.props.find((p)=>p.type === 'lamp' && at(p)[0] === 30 && at(p)[1] === 20);
        check.ok(lamp !== undefined && 'cell' in lamp.at && !lamp.at.pos.includes('e'), 'the end lamp stands clear of the trail');
        for (const p of trail)check.noProp({
            type: 'tuft',
            at: [
                at(p)[0],
                1,
                20
            ]
        });
        check.ok(!trails.some((p)=>at(p)[0] < 9), 'no trail beyond the fence');
        check.ok(!trails.some((p)=>at(p)[0] === 14), 'no trail into the block');
        const trees = dressing.props.filter((p)=>p.type === 'street-tree');
        check.ok(trees.length >= 4, `a row of street trees (${trees.length})`);
        for (const p of trees){
            check.equal(at(p)[1], 19, 'on the north verge');
            check.equal(at(p)[0] % 3, 0, 'every third cell');
            check.ok(at(p)[0] !== 26, 'not on the side street');
        }
        const backs = dressing.props.filter((p)=>p.rule === 'U06.town-edge' && (p.type === 'woodpile' || p.type === 'veg-patch'));
        check.ok(backs.length >= 2 && backs.length <= 9, `some rear walls are used (${backs.length})`);
        for (const p of backs)check.ok(at(p)[1] !== 20 && at(p)[1] !== 19, 'nothing on the street side');
    }
});
