import { CELL_H, keyX, keyY, keyZ } from '../../../src/core/grid.js';
import { defineGenerator } from '../../../src/gen/api.js';
import { MeshBuilder, PATTERN } from '../../../src/gen/mesh.js';
import { rampColor } from '../../../src/style/palette.js';
export default defineGenerator({
    kind: 'marble',
    build (s, plan) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: `marble:${s.color}`
        });
        const same = (c)=>plan.kinds.get(c) === 'marble' && plan.world.blocks.get(c)?.color === s.color;
        b.setColor(rampColor('marble', s.color)).setPattern(PATTERN.marble).setInk('mass');
        for (const cell of s.cells){
            const x = keyX(cell), y = keyY(cell) * CELL_H, z = keyZ(cell);
            const open = !same(cell + (1 << 14));
            const faces = [];
            if (open) faces.push('top');
            if (!same(cell - (1 << 14))) faces.push('bottom');
            if (!same(cell - (1 << 7))) faces.push('n');
            if (!same(cell + (1 << 7))) faces.push('s');
            if (!same(cell + 1)) faces.push('e');
            if (!same(cell - 1)) faces.push('w');
            b.box([
                x,
                y,
                z
            ], [
                x + 1,
                y + CELL_H,
                z + 1
            ], {
                only: faces,
                bevelTop: open
            });
        }
        return {
            mesh: b.build(),
            anchors
        };
    }
});
