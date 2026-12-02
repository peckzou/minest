import { E, S, turn } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { DOCK } from '../../style/dock.js';
import { deckTaken, dockSide, pierOf } from './dock-shape.js';
export function ladderSide(seaward) {
    const a = turn(seaward, 1), b = turn(seaward, 3);
    return a === E || a === S ? a : b;
}
export default defineRule({
    id: 'R-D02.pier',
    part: 'roles',
    tier: 1,
    priority: 4980,
    about: 'Reads: dock cells, the terrain and blocks beside them. Claims: the dock’s role. Emits: pier-head (sockets pier-end, fishing-spot), ladder.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'dock') continue;
            const pier = pierOf(facts, s.cells, DOCK.pierCells);
            if (pier) out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: pier
            });
        }
        return out;
    },
    apply (c, out, { facts }) {
        const structure = c.structure;
        out.role(structure, 'pier');
        const end = c.data.cells[c.data.cells.length - 1];
        if (deckTaken(facts, end)) return;
        const dir = c.data.seaward;
        const head = out.feature({
            type: 'pier-head',
            structure,
            cell: end,
            dir
        });
        out.socket({
            type: 'pier-end',
            owner: head,
            structure,
            cell: end,
            dir
        });
        out.socket({
            type: 'fishing-spot',
            owner: head,
            structure,
            cell: end,
            dir
        });
        const side = ladderSide(dir);
        if (dockSide(facts, end, side) === 'open') out.feature({
            type: 'ladder',
            structure,
            cell: end,
            dir: side,
            params: {
                length: 1
            }
        });
    }
});
