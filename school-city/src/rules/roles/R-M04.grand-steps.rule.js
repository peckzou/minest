import { above, keyX, keyY, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { grandSteps } from './R-M04.steps.js';
export default defineRule({
    id: 'R-M04.grand-steps',
    part: 'roles',
    tier: 2,
    priority: 5960,
    about: 'Reads: marble structures whose columns step up one level per row for 3+ rows, 2+ wide. Emits: broad-steps on the top cell of each row that leads on (socket seat); a door where the flight runs up to a wall of the mass; role grand-steps if the structure has none.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind === 'marble' && s.cells.length >= 6 && grandSteps(s, plan).length) out.push({
                anchor: s.cells[0],
                data: {
                    id: s.id
                }
            });
        }
        return out;
    },
    apply (c, out, { plan }) {
        const s = plan.structures.get(c.data.id);
        if (!plan.roles.has(s.id)) out.role(s.id, 'grand-steps');
        const mine = new Set(s.cells);
        const heads = [];
        for (const step of grandSteps(s, plan)){
            const f = out.feature({
                type: 'broad-steps',
                structure: s.id,
                cell: step.cell,
                dir: step.dir
            });
            out.socket({
                type: 'seat',
                owner: f,
                cell: step.cell,
                dir: step.dir,
                structure: s.id
            });
            const up = neighbor(step.cell, opposite(step.dir));
            const wall = up === NO_CELL ? NO_CELL : above(up);
            if (wall !== NO_CELL && mine.has(wall) && mine.has(above(wall)) && !mine.has(above(step.cell))) heads.push({
                cell: wall,
                dir: step.dir
            });
        }
        const rows = new Map();
        for (const h of heads){
            const row = `${h.dir}:${keyY(h.cell)}:${h.dir === 0 || h.dir === 2 ? keyZ(h.cell) : keyX(h.cell)}`;
            const list = rows.get(row);
            if (list) list.push(h);
            else rows.set(row, [
                h
            ]);
        }
        for (const list of rows.values()){
            const h = list[Math.floor((list.length - 1) / 2)];
            const door = out.feature({
                type: 'door',
                variant: 'plain',
                structure: s.id,
                cell: h.cell,
                dir: h.dir
            });
            out.socket({
                type: 'door',
                owner: door,
                cell: h.cell,
                dir: h.dir,
                structure: s.id
            });
        }
    }
});
