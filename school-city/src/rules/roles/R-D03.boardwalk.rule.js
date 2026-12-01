import { above, NO_CELL, turn } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { DOCK } from '../../style/dock.js';
import { boardwalkOf, deckTaken, dockSide } from './dock-shape.js';
export default defineRule({
    id: 'R-D03.boardwalk',
    part: 'roles',
    tier: 2,
    priority: 4970,
    about: 'Reads: dock cells and the terrain beside them. Claims: the dock’s role. Emits: rope railings on both sides.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'dock') continue;
            const line = boardwalkOf(facts, s.cells, DOCK.boardwalkCells);
            if (line) out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: line
            });
        }
        return out;
    },
    apply (c, out, { facts }) {
        const structure = c.structure;
        out.role(structure, 'boardwalk');
        for (const cell of c.data.cells){
            const deck = above(cell);
            if (deck === NO_CELL || deckTaken(facts, cell)) continue;
            for (const dir of [
                turn(c.data.fwd, 1),
                turn(c.data.fwd, 3)
            ]){
                if (dockSide(facts, cell, dir) === 'open') out.feature({
                    type: 'railing',
                    variant: 'rope',
                    structure,
                    cell: deck,
                    dir
                });
            }
        }
    }
});
