import { edgeCells, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { WALL } from '../../style/edges.js';
import { cellsBeyond, DIRS, edgeEndIsFree } from '../joinery/edges-lib.js';
export function wallRoleOf(f, s) {
    const castle = (c)=>c !== NO_CELL && (f.kinds.get(c) === 'marble' || f.kinds.get(c) === 'tower');
    const garden = (c)=>c !== NO_CELL && f.world.floors.get(c) === 'garden';
    let byGarden = false;
    for (const c of s.cells){
        if (DIRS.some((d)=>castle(neighbor(c, d)))) return 'curtain-wall';
        if (garden(c) || DIRS.some((d)=>garden(neighbor(c, d)))) byGarden = true;
    }
    for (const e of s.edges){
        const sides = edgeCells(e);
        if (sides.some(castle)) return 'curtain-wall';
        for (const end of [
            0,
            1
        ]){
            if (edgeEndIsFree(f, e, end, 'wall') && cellsBeyond(e, end).some(castle)) return 'curtain-wall';
        }
        if (sides.some(garden)) byGarden = true;
    }
    return byGarden ? 'garden-wall' : 'low-wall';
}
export function castleTint(f, s) {
    const found = {};
    const look = (c)=>{
        if (c === NO_CELL) return;
        const k = f.kinds.get(c);
        if (k !== 'tower' && k !== 'marble') return;
        found[k] ??= f.world.blocks.get(c)?.color ?? 0;
    };
    for (const c of s.cells)for (const d of DIRS)look(neighbor(c, d));
    for (const e of s.edges){
        edgeCells(e).forEach(look);
        for (const end of [
            0,
            1
        ])if (edgeEndIsFree(f, e, end, 'wall')) cellsBeyond(e, end).forEach(look);
    }
    return ((found.tower ?? found.marble ?? 0) % 8 + 8) % 8;
}
export default defineRule({
    id: 'R-E02.wall-style',
    part: 'roles',
    tier: 1,
    priority: 3980,
    about: 'Reads: marble and towers beside a wall run, garden floors on or beside it. Claims: the run’s role. Tags a garden wall with creepers by seeded chance, and a curtain wall with the stone of the tower or marble it touches.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'wall') continue;
            const role = wallRoleOf(facts, s);
            out.push({
                anchor: s.cells[0] ?? s.edges[0] >> 1,
                structure: s.id,
                data: {
                    role,
                    tint: role === 'curtain-wall' ? castleTint(facts, s) : 0
                }
            });
        }
        return out;
    },
    apply (c, out, { rand }) {
        out.role(c.structure, c.data.role);
        if (c.data.role === 'garden-wall' && rand('creepers') < WALL.creepers) out.tag(c.structure, 'creepers');
        if (c.data.role === 'curtain-wall') out.tag(c.structure, `stone:${c.data.tint}`);
    }
});
