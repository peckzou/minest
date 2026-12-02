import { keyY, neighbor, NO_CELL } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { wildGrass } from '../../resolve/facts/grass.fact.js';
import { leftovers } from '../../resolve/facts/leftovers.fact.js';
import { edgeBetween } from '../../resolve/facts/lib.js';
import { DRESSING } from '../../style/dressing.js';
import { heightAt, onGround } from '../decoration/lib.js';
import { orchards } from './orchards.fact.js';
const GREEN_REACH = 8;
const GREEN_MIN = 9;
const GREEN_MAX = 100;
const GREEN_HOUSES = 4;
const CASTLE_ROLES = new Set([
    'keep',
    'gatehouse',
    'curtain-wall',
    'castle-turret'
]);
const DRYING_HOUSES = 3;
const DRYING_MAX = 20;
const BURGAGE_MAX = 80;
const COURT_MIN = 4;
const COURT_MAX = 16;
function wide(cells) {
    const xs = new Set(cells.map((c)=>c & 255)), zs = new Set(cells.map((c)=>c >> 8 & 255));
    return xs.size >= 2 && zs.size >= 2;
}
export const landUse = defineFact('landUse', (f)=>{
    const byCell = new Map();
    const grass = wildGrass(f);
    const shape = f.shape;
    const gardens = [];
    for (const ft of shape.features){
        if (ft.type !== 'door' || ft.cell === undefined || ft.dir === undefined) continue;
        if (ft.params?.main !== 1) continue;
        if (f.kinds.get(ft.cell) !== 'house') continue;
        const dir = ft.dir;
        const cell = neighbor(ft.cell, dir);
        if (cell === NO_CELL || !grass.has(cell) || keyY(cell) !== keyY(ft.cell)) continue;
        const street = neighbor(cell, dir);
        if (street === NO_CELL || f.world.floors.get(street) !== 'path' || !onGround(f, street)) continue;
        if (edgeBetween(f, cell, dir)) continue;
        if (byCell.has(cell)) continue;
        gardens.push({
            cell,
            dir,
            house: ft.structure,
            door: ft.cell,
            closed: [
                false,
                false
            ]
        });
        byCell.set(cell, {
            use: 'front-garden',
            garden: gardens[gardens.length - 1]
        });
    }
    for (const g of gardens){
        const flank = (d)=>{
            const n = neighbor(g.cell, d);
            if (n === NO_CELL || edgeBetween(f, g.cell, d)) return false;
            if (f.kinds.has(n) || heightAt(f, n & 255, n >> 8 & 255) !== keyY(g.cell)) return false;
            const other = byCell.get(n);
            if (other && other.use === 'front-garden' && other.garden.dir === g.dir) return d === 1 || d === 2;
            return true;
        };
        const minus = (g.dir + 3) % 4, plus = (g.dir + 1) % 4;
        g.closed = [
            flank(minus),
            flank(plus)
        ];
    }
    const orchardUses = [];
    for (const o of orchards(f).list){
        const cells = o.cells.filter((c)=>grass.has(c) && !byCell.has(c));
        if (!cells.length) continue;
        const use = {
            orchard: o,
            cells
        };
        orchardUses.push(use);
        for (const c of cells)byCell.set(c, {
            use: 'orchard',
            orchard: use
        });
    }
    const mainDoors = new Set();
    for (const ft of shape.features){
        if (ft.type === 'door' && ft.cell !== undefined && ft.dir !== undefined && ft.params?.main === 1) mainDoors.add(`${ft.cell}:${ft.dir}`);
    }
    const burgages = [];
    const fields = [];
    const courtyards = [];
    const backYards = [];
    const dryingGreens = [];
    const baileys = [];
    const pocketParks = [];
    for (const l of leftovers(f).list){
        const cells = l.cells.filter((c)=>!byCell.has(c));
        if (!cells.length) continue;
        const kinds = l.structures.map((id)=>f.structures.get(id)?.kind);
        const trees = kinds.filter((k)=>k === 'tree').length;
        const built = kinds.some((k)=>k !== 'tree' && k !== 'fence' && k !== 'wall');
        const houses = l.structures.filter((id)=>f.structures.get(id)?.kind === 'house');
        const fenced = l.bounds.has('fence') || l.bounds.has('wall');
        const open = l.bounds.has('floor') || l.bounds.has('cliff') || l.bounds.has('water');
        const castleParts = l.structures.filter((id)=>CASTLE_ROLES.has(shape.roles.get(id)?.role ?? '')).length;
        const castleBound = l.structures.some((id)=>shape.roles.get(id)?.role === 'keep' || shape.roles.get(id)?.role === 'gatehouse');
        if (castleParts >= 2 && castleBound && !l.bounds.has('water') && cells.length >= 4 && cells.length === l.cells.length) {
            const patch = {
                cells,
                houses
            };
            baileys.push(patch);
            for (const c of cells)byCell.set(c, {
                use: 'bailey',
                patch
            });
            continue;
        }
        const school = cells.some((c)=>[
                0,
                1,
                2,
                3
            ].some((d)=>{
                const n = neighbor(c, d);
                return n !== NO_CELL && shape.roles.get(f.structureAt.get(n) ?? -1)?.role === 'schoolhouse';
            }));
        const burgage = !school && fenced && !open && trees < DRESSING.parkTrees && cells.length > DRESSING.yardMax && cells.length <= BURGAGE_MAX && kinds.every((k)=>k === 'house' || k === 'tree' || k === 'fence' || k === 'wall') ? burgageOf(cells) : null;
        if (burgage) {
            burgages.push(burgage);
            for (const c of cells)byCell.set(c, {
                use: 'burgage',
                burgage
            });
        } else if (!school && fenced && !open && !built && cells.length >= DRESSING.fieldMin) {
            const kind = trees >= DRESSING.parkTrees ? 'park' : l.bounds.has('wall') && !l.bounds.has('fence') ? 'walled-garden' : 'paddock';
            const field = {
                kind,
                cells,
                trees
            };
            fields.push(field);
            for (const c of cells)byCell.set(c, {
                use: 'field',
                field
            });
        } else if (!l.streets.length && !l.plazas.length && built && trees === 0 && cells.length === l.cells.length && cells.length >= COURT_MIN && cells.length <= COURT_MAX && wide(cells) && [
            ...l.bounds
        ].every((b)=>b === 'structure')) {
            const patch = {
                cells,
                houses
            };
            courtyards.push(patch);
            for (const c of cells)byCell.set(c, {
                use: 'courtyard',
                patch
            });
        } else if (!l.streets.length && !l.plazas.length && houses.length && cells.length <= DRESSING.yardMax) {
            const patch = {
                cells,
                houses
            };
            backYards.push(patch);
            for (const c of cells)byCell.set(c, {
                use: 'back-yard',
                patch
            });
        } else if (!l.streets.length && !l.plazas.length && !fenced && !open && houses.length >= DRYING_HOUSES && trees < DRESSING.parkTrees && cells.length <= DRYING_MAX && cells.length === l.cells.length) {
            const patch = {
                cells,
                houses
            };
            dryingGreens.push(patch);
            for (const c of cells)byCell.set(c, {
                use: 'drying-green',
                patch
            });
        } else if ((l.streets.length || l.plazas.length) && cells.length >= DRESSING.parkMin && cells.length <= DRESSING.parkMax) {
            const patch = {
                cells,
                houses
            };
            pocketParks.push(patch);
            for (const c of cells)byCell.set(c, {
                use: 'pocket-park',
                patch
            });
        }
    }
    const greens = [];
    const seers = new Map();
    const sides = new Map();
    const see = (c, id, d)=>{
        let set = seers.get(c);
        if (!set) seers.set(c, set = new Set());
        set.add(id);
        let ds = sides.get(c);
        if (!ds) sides.set(c, ds = new Set());
        ds.add(d);
    };
    for (const fc of facades(f).list){
        if (fc.kind !== 'house' || fc.storey !== 1) continue;
        for (const side of [
            0,
            1,
            3
        ]){
            let c = side ? neighbor(fc.cell, (fc.dir + side) % 4) : fc.cell;
            if (c === NO_CELL) continue;
            for(let k = 1; k <= GREEN_REACH; k++){
                const back = (fc.dir + 2) % 4;
                c = neighbor(c, fc.dir);
                if (c === NO_CELL || edgeBetween(f, c, back)) break;
                if (f.kinds.get(c) === 'tree') continue;
                if (!grass.has(c) || byCell.has(c)) break;
                see(c, fc.structure, fc.dir);
            }
        }
    }
    const squares = plazas(f).list.filter((p)=>p.square).flatMap((p)=>p.cells);
    const opposite = (ds)=>ds.has(0) && ds.has(2) || ds.has(1) && ds.has(3);
    const isHouse = (c)=>c !== NO_CELL && f.kinds.get(c) === 'house';
    const gap = (c)=>isHouse(neighbor(c, 0)) && isHouse(neighbor(c, 2)) || isHouse(neighbor(c, 1)) && isHouse(neighbor(c, 3));
    const heart = new Set([
        ...seers
    ].filter(([c, s])=>s.size >= 2 && opposite(sides.get(c)) && !gap(c)).map(([c])=>c));
    const seen = new Set();
    for (const start of [
        ...heart
    ].sort((a, b)=>a - b)){
        if (seen.has(start)) continue;
        const cells = [];
        const stack = [
            start
        ];
        seen.add(start);
        while(stack.length){
            const c = stack.pop();
            cells.push(c);
            for (const d of [
                0,
                1,
                2,
                3
            ]){
                const n = neighbor(c, d);
                if (n !== NO_CELL && heart.has(n) && !seen.has(n) && !edgeBetween(f, c, d)) {
                    seen.add(n);
                    stack.push(n);
                }
            }
        }
        const inPatch = new Set(cells);
        const block = (x0, z0)=>{
            for(let dz = 0; dz < 3; dz++)for(let dx = 0; dx < 3; dx++)if (!inPatch.has(cells[0] - (cells[0] & 255) - ((cells[0] >> 8 & 255) << 8) + (x0 + dx) + (z0 + dz << 8))) return false;
            return true;
        };
        const kept = cells.filter((c)=>{
            const x = c & 255, z = c >> 8 & 255;
            for(let oz = -2; oz <= 0; oz++)for(let ox = -2; ox <= 0; ox++)if (block(x + ox, z + oz)) return true;
            return false;
        });
        cells.length = 0;
        cells.push(...kept);
        if (cells.length < GREEN_MIN || cells.length > GREEN_MAX) continue;
        const houses = new Set();
        for (const c of cells)for (const h of seers.get(c))houses.add(h);
        if (houses.size < GREEN_HOUSES) continue;
        let bx0 = 99, bx1 = -1, bz0 = 99, bz1 = -1;
        for (const h of houses){
            for (const c of f.structures.get(h)?.cells ?? []){
                bx0 = Math.min(bx0, c & 255);
                bx1 = Math.max(bx1, c & 255);
                bz0 = Math.min(bz0, c >> 8 & 255);
                bz1 = Math.max(bz1, c >> 8 & 255);
            }
        }
        const inside = cells.filter((c)=>(c & 255) >= bx0 - 1 && (c & 255) <= bx1 + 1 && (c >> 8 & 255) >= bz0 - 1 && (c >> 8 & 255) <= bz1 + 1);
        cells.length = 0;
        cells.push(...inside);
        if (cells.length < GREEN_MIN) continue;
        const street = cells.some((c)=>[
                0,
                1,
                2,
                3
            ].some((d)=>f.world.floors.get(neighbor(c, d)) === 'path'));
        if (!street) continue;
        const col = (c)=>[
                c & 255,
                c >> 8 & 255
            ];
        if (squares.some((q)=>cells.some((c)=>Math.abs(col(q)[0] - col(c)[0]) + Math.abs(col(q)[1] - col(c)[1]) <= 4))) continue;
        cells.sort((a, b)=>a - b);
        const green = {
            cells,
            houses: [
                ...houses
            ].sort((a, b)=>a - b)
        };
        greens.push(green);
        for (const c of cells)byCell.set(c, {
            use: 'green',
            green
        });
    }
    return {
        byCell,
        frontGardens: gardens,
        fields,
        burgages,
        courtyards,
        backYards,
        pocketParks,
        greens,
        dryingGreens,
        orchards: orchardUses,
        baileys
    };
    function burgageOf(cells) {
        const rows = new Map();
        for (const c of cells){
            for (const d of [
                0,
                1,
                2,
                3
            ]){
                const n = neighbor(c, d);
                if (n === NO_CELL || f.kinds.get(n) !== 'house' || mainDoors.has(`${n}:${(d + 2) % 4}`)) continue;
                const id = f.structureAt.get(n);
                let row = rows.get(d);
                if (!row) rows.set(d, row = new Map());
                let along = row.get(id);
                if (!along) row.set(id, along = new Set());
                along.add(d === 0 || d === 2 ? c & 255 : c >> 8 & 255);
            }
        }
        let best = null;
        for (const [d, row] of [
            ...rows
        ].sort((a, b)=>a[0] - b[0]))if (!best || row.size > best[1].size) best = [
            d,
            row
        ];
        if (!best || best[1].size < 2) return null;
        const houses = [
            ...best[1]
        ].map(([id, along])=>({
                id,
                along: [
                    ...along
                ].sort((a, b)=>a - b)
            })).sort((a, b)=>a.along[0] - b.along[0] || a.id - b.id);
        return {
            cells,
            dir: best[0],
            houses
        };
    }
});
