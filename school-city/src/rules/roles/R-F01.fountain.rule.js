import { key, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { FOUNTAIN } from '../../style/props.js';
import { fountainSocketId, fountainSockets } from './ground-props.js';
import { yardAt } from './ground-yard.js';
const DIRS = [
    0,
    1,
    2,
    3
];
const squares = new WeakMap();
function isSquare(f, id) {
    if (id === undefined) return false;
    let known = squares.get(f);
    if (!known) squares.set(f, known = new Map());
    const hit = known.get(id);
    if (hit !== undefined) return hit;
    const s = f.structures.get(id);
    let square = false;
    if (s && s.kind === 'plaza' && s.cells.length >= 9) {
        const cells = new Set(s.cells);
        square = s.cells.some((c)=>{
            const x = keyX(c), y = keyY(c), z = keyZ(c);
            for(let dz = 0; dz < 3; dz++)for(let dx = 0; dx < 3; dx++)if (!cells.has(key(x + dx, y, z + dz))) return false;
            return true;
        });
    }
    known.set(id, square);
    return square;
}
export function fountainRole(f, cell) {
    if (isSquare(f, f.floorAt.get(cell))) return 'tiered-fountain';
    const around = new Map();
    for (const d of DIRS){
        const n = neighbor(cell, d);
        const id = n === NO_CELL ? undefined : f.floorAt.get(n);
        if (id !== undefined && isSquare(f, id)) around.set(id, (around.get(id) ?? 0) + 1);
    }
    for (const sides of around.values())if (sides >= FOUNTAIN.squareSides) return 'tiered-fountain';
    if (yardAt(f, cell)) return 'well';
    if (f.world.floors.get(cell) === 'garden') return 'birdbath';
    return 'basin';
}
export default defineRule({
    id: 'R-F01.fountain',
    part: 'roles',
    tier: 1,
    priority: 3990,
    about: 'Reads: plazas (square), the yard the cell lies in, the floor in the cell. Claims: the fountain’s role. Emits water-surface, water-jet and perch sockets.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'fountain') continue;
            const cell = s.cells[0];
            out.push({
                anchor: cell,
                structure: s.id,
                data: {
                    role: fountainRole(facts, cell)
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, c.data.role);
        for (const s of fountainSockets(c.data.role)){
            out.socket({
                id: fountainSocketId(c.anchor, s),
                type: s.type,
                name: s.name,
                cell: c.anchor,
                structure: c.structure
            });
        }
    }
});
