import { above, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { DEPTH } from '../../style/depth.js';
const RULE = 'U09.vista-end';
export default defineRule({
    id: RULE,
    part: 'joinery',
    tier: 2,
    priority: 915,
    about: 'Reads: streets (straight segments of 5+), facades, roles, door and balcony features. Emits: one vista feature (clock, niche, doorway or oriel) on the facade cell a long straight street runs into.',
    find ({ facts, plan }) {
        const all = facades(facts);
        const min = Math.max(2, Math.round(DEPTH.vistaStreet));
        const out = [];
        const seen = new Set();
        for (const street of streets(facts).list){
            for (const seg of street.segments){
                if (seg.length < min) continue;
                const ends = seg.axis === 'x' ? [
                    [
                        seg.cells[0],
                        3
                    ],
                    [
                        seg.cells[seg.cells.length - 1],
                        1
                    ]
                ] : [
                    [
                        seg.cells[0],
                        0
                    ],
                    [
                        seg.cells[seg.cells.length - 1],
                        2
                    ]
                ];
                for (const [end, outward] of ends){
                    const wallCell = neighbor(end, outward);
                    if (wallCell === NO_CELL || facts.kinds.get(wallCell) !== 'house') continue;
                    const s = facts.structureAt.get(wallCell);
                    if (s === undefined) continue;
                    const dir = opposite(outward);
                    const fc = all.at(wallCell, dir);
                    if (!fc || fc.structure !== s || fc.touching) continue;
                    const role = plan.roles.get(s)?.role;
                    if (role === 'town-hall' || role === 'greenhouse') continue;
                    const feats = plan.featuresByStructure.get(s) ?? [];
                    const has = (type, cell)=>feats.some((f)=>f.type === type && f.cell === cell && f.dir === dir);
                    const column = [
                        wallCell
                    ];
                    for(let c = above(wallCell); facts.structureAt.get(c) === s && all.at(c, dir) && !all.at(c, dir).touching; c = above(c))column.push(c);
                    const upper = column.length >= 2 && !has('balcony', column[1]) ? column[1] : null;
                    const top = column.length >= 2 ? column[column.length - 1] : null;
                    let pick = null;
                    if (has('door', wallCell)) pick = role === 'shop' ? upper !== null ? [
                        upper,
                        'oriel'
                    ] : null : [
                        wallCell,
                        'doorway'
                    ];
                    else if (role === 'chapel') pick = [
                        upper ?? wallCell,
                        'niche'
                    ];
                    else if ((role === 'manor' || role === 'inn') && top !== null) pick = [
                        top,
                        'clock'
                    ];
                    else if (upper !== null) pick = [
                        upper,
                        'oriel'
                    ];
                    else if (column.length === 1) pick = [
                        wallCell,
                        'niche'
                    ];
                    if (!pick || has('vista', pick[0])) continue;
                    const k = pick[0] * 4 + dir;
                    if (seen.has(k)) continue;
                    seen.add(k);
                    out.push({
                        anchor: pick[0],
                        structure: s,
                        key: dir,
                        data: {
                            cell: pick[0],
                            dir,
                            variant: pick[1]
                        }
                    });
                }
            }
        }
        return out;
    },
    apply (c, out, ctx) {
        const { cell, dir, variant } = c.data;
        const look = Math.floor(ctx.rand('look') * 1000);
        const id = out.feature({
            type: 'vista',
            variant,
            structure: c.structure,
            cell,
            dir,
            params: {
                look
            }
        });
        if (variant === 'clock') out.socket({
            type: 'clock-hands',
            owner: id,
            structure: c.structure,
            cell,
            dir
        });
    }
});
