import { columnIndex, KEY_LEVEL, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../src/core/grid.js';
import { scenario } from '../../src/scenario/index.js';
import { generateTerrain } from '../../src/terrain/terrain.js';
import { generateIsland2 } from '../../src/terrain/terrain2.js';
import { CHARACTER_NAMES, PROMISES } from '../../src/townmaker/character.js';
import { planTown } from '../../src/townmaker/index.js';
import { decodeTown } from '../../src/world/save.js';
import { LEGACY_TOWNS } from './grown-town-legacy.js';
export function editsOf(w, t) {
    const ground = (c)=>c >> 16 === t.height[(c & 255) + (c >> 8 & 255) * SIZE_X];
    const out = [];
    for (const [cell, floor] of w.floors)if (ground(cell)) out.push({
        type: 'placeFloor',
        cell,
        floor
    });
    const blocks = [
        ...w.blocks
    ].sort((a, b)=>a[1].seq - b[1].seq);
    for (const [cell, b] of blocks){
        const under = cell - KEY_LEVEL;
        out.push({
            type: 'placeBlock',
            cell,
            kind: b.kind,
            color: b.color,
            rot: b.rot,
            from: cell >= KEY_LEVEL && w.blocks.has(under) ? under : null
        });
    }
    for (const [cell, floor] of w.floors)if (!ground(cell)) out.push({
        type: 'placeFloor',
        cell,
        floor
    });
    for (const [edge, kind] of w.edges)out.push({
        type: 'placeEdge',
        edge,
        kind
    });
    return out;
}
export function grownTown(n, seed, gen = 1, character) {
    const terrain = generateTerrain(seed, gen);
    const legacy = typeof n === 'number' ? LEGACY_TOWNS[n] : undefined;
    const decoded = legacy ? decodeTown(legacy) : null;
    const fresh = planTown(terrain, seed, character ? {
        character
    } : {});
    const plan = decoded?.ok ? {
        ...fresh,
        edits: editsOf(decoded.world, terrain)
    } : fresh;
    const at = (name)=>{
        const d = plan.districts.find((x)=>x.name === name) ?? plan.districts.find((x)=>x.name.startsWith(name) && /^\d+$/.test(x.name.slice(name.length)));
        return d ? [
            d.x,
            d.z
        ] : null;
    };
    const level = (x, z)=>terrain.height[columnIndex(Math.round(x), Math.round(z))] ?? 1;
    let sx = 0, sz = 0, land = 0;
    for(let z = 0; z < SIZE_Z; z++)for(let x = 0; x < SIZE_X; x++)if (terrain.height[columnIndex(x, z)] > 0) {
        sx += x;
        sz += z;
        land++;
    }
    const mid = [
        sx / land + 0.5,
        1,
        sz / land + 0.5
    ];
    const cameras = [
        {
            name: 'overview',
            yaw: 45,
            pitch: 35,
            zoom: 1.6,
            target: mid
        },
        {
            name: 'overview-ne',
            yaw: 135,
            pitch: 35,
            zoom: 1.6,
            target: mid
        },
        {
            name: 'overview-nw',
            yaw: 225,
            pitch: 35,
            zoom: 1.6,
            target: mid
        },
        {
            name: 'overview-sw',
            yaw: 315,
            pitch: 35,
            zoom: 1.6,
            target: mid
        }
    ];
    const close = [
        [
            'square',
            'square',
            45,
            4
        ],
        [
            'square',
            'square-back',
            225,
            3.2
        ],
        [
            'harbour',
            'harbour',
            45,
            3.6
        ],
        [
            'castle',
            'castle',
            45,
            3.4
        ],
        [
            'acropolis',
            'acropolis',
            135,
            3.6
        ],
        [
            'housing0',
            'houses',
            45,
            3.8
        ],
        [
            'mill-corner',
            'mill-corner',
            45,
            5.5
        ],
        [
            'chapel',
            'chapel',
            225,
            4.5
        ],
        [
            'manor',
            'manor',
            315,
            4
        ],
        [
            'mill',
            'mill',
            45,
            4.5
        ],
        [
            'lighthouse',
            'lighthouse',
            315,
            4.5
        ],
        [
            'village-green',
            'green',
            45,
            4
        ],
        [
            'fields',
            'fields',
            45,
            4
        ],
        [
            'park',
            'park',
            45,
            4.5
        ],
        [
            'riverside',
            'riverside',
            135,
            3.6
        ],
        [
            'inhabited-bridge',
            'bridge-shops',
            45,
            5
        ],
        [
            'hilltop',
            'hilltop',
            45,
            3.4
        ]
    ];
    for (const [district, name, yaw, zoom] of legacy ? [] : close){
        const p = at(district);
        if (!p) continue;
        cameras.push({
            name,
            yaw,
            pitch: name === 'square' ? 44 : 32,
            zoom,
            target: [
                p[0] + 0.5,
                level(p[0], p[1]) + 0.5,
                p[1] + 0.5
            ]
        });
    }
    for (const d of legacy ? [] : plan.districts.filter((x)=>x.name.startsWith('windmill-'))){
        cameras.push({
            name: d.name,
            yaw: 45,
            pitch: 28,
            zoom: 5,
            target: [
                d.x + 0.5,
                level(d.x, d.z) + 1,
                d.z + 0.5
            ]
        });
    }
    if (gen === 2 && !legacy) {
        const seen = new Set();
        let i = 0;
        for (const e of plan.edits){
            if (e.type !== 'placeBlock' || e.kind !== 'arch') continue;
            const x = keyX(e.cell), z = keyZ(e.cell);
            if (terrain.height[columnIndex(x, z)] !== 0) continue;
            const near = [
                ...seen
            ].some((c)=>Math.abs(c % SIZE_X - x) + Math.abs(Math.floor(c / SIZE_X) - z) < 8);
            seen.add(columnIndex(x, z));
            if (near || i >= 3) continue;
            cameras.push({
                name: `bridge-${++i}`,
                yaw: 45 + 90 * (i % 2),
                pitch: 26,
                zoom: 5.5,
                target: [
                    x + 0.5,
                    keyY(e.cell) + 0.5,
                    z + 0.5
                ]
            });
        }
        const isl = generateIsland2(seed, (s2)=>generateTerrain(s2, 1));
        const river = [];
        for(let c = 0; c < isl.river.length; c++)if (isl.river[c]) river.push(c);
        if (river.length) {
            const c = river[Math.floor(river.length / 2)];
            cameras.push({
                name: 'river',
                yaw: 135,
                pitch: 30,
                zoom: 3.4,
                target: [
                    c % SIZE_X + 0.5,
                    0.5,
                    Math.floor(c / SIZE_X) + 0.5
                ]
            });
        }
    }
    const sq = legacy ? null : plan.square;
    const town = sq ? [
        sq.x + 0.5,
        sq.h + 0.5,
        sq.z + 0.5
    ] : mid;
    cameras.push({
        name: 'town',
        yaw: 45,
        pitch: 33,
        zoom: 2.4,
        target: town
    }, {
        name: 'dusk',
        yaw: 45,
        pitch: 35,
        zoom: 1.6,
        target: mid,
        time: 'dusk'
    }, {
        name: 'dusk-town',
        yaw: 45,
        pitch: 33,
        zoom: 2.4,
        target: town,
        time: 'dusk'
    }, {
        name: 'night',
        yaw: 45,
        pitch: 35,
        zoom: 1.6,
        target: mid,
        time: 'night'
    }, {
        name: 'night-town',
        yaw: 45,
        pitch: 33,
        zoom: 2.4,
        target: town,
        time: 'night'
    });
    return scenario({
        name: typeof n === 'number' ? `grown-town-${n}` : `grown-${n}`,
        seed,
        about: `Grow a town on generator ${gen}'s island for seed ${seed}: a ${CHARACTER_NAMES[plan.character]} (with a touch of ${CHARACTER_NAMES[plan.secondary]}), every edit legal, district by district.`,
        terrain: 'generated',
        terrainGen: gen,
        build (b) {
            for (const e of plan.edits)b.edit(e);
        },
        cameras,
        expect (shape, dressing, check) {
            const roles = new Set([
                ...shape.roles.values()
            ].map((r)=>r.role));
            check.ok(roles.size >= 25, `a grown town shows plenty (has ${roles.size} roles)`);
            if (!legacy) for (const group of PROMISES[plan.character])check.ok(group.some((r)=>roles.has(r)), `a ${CHARACTER_NAMES[plan.character]} has a ${group.join(' or ')}`);
            check.ok(roles.has('chapel') || roles.has('town-hall'), 'a chapel or a town hall');
            check.ok(dressing.props.some((p)=>p.rule.startsWith('D01')), 'street lamps');
        }
    });
}
