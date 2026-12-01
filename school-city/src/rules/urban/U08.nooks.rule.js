import { DIR4, key, keyX, keyY, keyZ, neighbor, NO_CELL, opposite, SIZE_X, SIZE_Y, SIZE_Z } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS, standable } from '../../resolve/facts/lib.js';
import { occupancy, SOLID, TERRAIN } from '../../resolve/facts/occupancy.fact.js';
import { DRESSING } from '../../style/dressing.js';
import { clearways, edgePos } from '../decoration/clearways.fact.js';
import { lucky } from '../decoration/lib.js';
import { landUse } from './land-use.fact.js';
import { emit } from './plots.js';
const RULE = 'U08.nooks';
const PATTERN_OF_THINGS = [
    'crates',
    'cat',
    'cart',
    'barrels',
    'fountain',
    'kiosk',
    'crates',
    'cart',
    'barrels',
    'cat'
];
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 920,
    about: 'Reads: occupancy (stairs, solid sides, blocks overhead), broad-steps features, landUse, clearways. Claims: the centre slot of the nook cell and the slot its thing stands on.',
    find ({ facts, seed, plan }) {
        const occ = occupancy(facts);
        const clear = clearways(facts);
        const uses = landUse(facts);
        const steps = new Set();
        for (const f of plan.features)if (f.type === 'broad-steps' && f.cell !== undefined) steps.add(f.cell);
        const maybe = new Set();
        for (const [c, k] of facts.kinds){
            if (k === 'stairs' || steps.has(c)) for (const d of DIRS)maybe.add(neighbor(c, d));
            if (occ.flags[c] & SOLID) {
                for (const dy of [
                    1,
                    2
                ])if (keyY(c) - dy >= 1) maybe.add(c - dy * (1 << 14));
            }
        }
        const base = hash(seed, RULE, 'pattern');
        const out = [];
        for (const c of [
            ...maybe
        ].sort((a, b)=>a - b)){
            if (c === NO_CELL || c < 0 || facts.kinds.has(c) || !standable(facts, c)) continue;
            if (facts.world.floors.get(c) === 'path' || facts.world.floors.get(c) === 'garden' || uses.byCell.has(c)) continue;
            if (!clear.free(c, 'c') || clear.doorFronts.has(c) || clear.stairEnds.has(c)) continue;
            const x = keyX(c), y = keyY(c), z = keyZ(c);
            if (x < 1 || z < 1 || x > SIZE_X - 2 || z > SIZE_Z - 2) continue;
            const isStair = (n)=>occ.kindAt(n) === 'stairs' || steps.has(n);
            const solidSides = DIRS.filter((d)=>(occ.flags[neighbor(c, d)] & SOLID) !== 0 || isStair(neighbor(c, d)));
            const stairSide = DIRS.some((d)=>isStair(neighbor(c, d)));
            let covered = false;
            for (const dy of [
                1,
                2
            ])if (y + dy < SIZE_Y && occ.flags[key(x, y + dy, z)] & SOLID) covered = true;
            if (!stairSide && !covered) continue;
            if (solidSides.length + (covered ? 1 : 0) < 2) continue;
            if (!lucky(seed, RULE, c, 'nook', DRESSING.nook)) continue;
            const wall = solidSides.find((d)=>{
                const n = neighbor(c, d);
                return occ.kindAt(n) !== undefined && occ.kindAt(n) !== 'stairs' && !(occ.flags[n] & TERRAIN);
            });
            const front = DIRS.find((d)=>{
                const n = key(x + DIR4[d][0], y, z + DIR4[d][1]);
                const f = facts.world.floors.get(n);
                return !facts.kinds.has(n) && (f === 'path' || f === 'plaza');
            });
            const start = (base + x * 3 + z * 7) % PATTERN_OF_THINGS.length;
            const look = hash(seed, RULE, 'look', c) % 1000;
            let item = null;
            for(let i = 0; i < PATTERN_OF_THINGS.length && !item; i++){
                const thing = PATTERN_OF_THINGS[(start + i) % PATTERN_OF_THINGS.length];
                if (thing === 'fountain') {
                    if (wall !== undefined && clear.free(c, edgePos(wall))) item = {
                        type: 'wall-fountain',
                        cell: c,
                        pos: edgePos(wall),
                        face: opposite(wall)
                    };
                } else if (thing === 'kiosk') {
                    if (front !== undefined && !covered) item = {
                        type: 'kiosk',
                        cell: c,
                        pos: 'c',
                        face: front,
                        params: {
                            color: look % 4
                        }
                    };
                } else if (thing === 'cart') {
                    if (!covered || solidSides.length < 3) item = {
                        type: 'cart',
                        cell: c,
                        pos: 'c',
                        params: {
                            look
                        }
                    };
                } else item = {
                    type: 'goods-stack',
                    variant: thing,
                    cell: c,
                    pos: 'c',
                    params: {
                        look
                    }
                };
            }
            if (item) out.push({
                anchor: c,
                data: item
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.floor(c.anchor, 'c'),
            slot.floor(c.anchor, c.data.pos)
        ],
    apply: (c, out)=>emit(out, [
            c.data
        ])
});
