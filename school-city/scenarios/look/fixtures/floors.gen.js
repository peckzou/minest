import { CELL_H, keyX, keyY, keyZ } from '../../../src/core/grid.js';
import { defineGenerator } from '../../../src/gen/api.js';
import { MeshBuilder, PATTERN } from '../../../src/gen/mesh.js';
import { PALETTE } from '../../../src/style/palette.js';
const LIFT = 0.012;
const MARGIN = 0.14;
export const pathFixture = defineGenerator({
    kind: 'path',
    build (s, plan) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: 'look-path'
        });
        b.setColor(PALETTE.path).setPattern(PATTERN.dirt).setInk('path');
        const floor = (c)=>plan.world.floors.has(c);
        for (const cell of s.cells){
            const x = keyX(cell), y = keyY(cell) * CELL_H + LIFT, z = keyZ(cell);
            const rect = (x0, z0, x1, z1)=>{
                b.quad([
                    x + x0,
                    y,
                    z + z1
                ], [
                    x + x1,
                    y,
                    z + z1
                ], [
                    x + x1,
                    y,
                    z + z0
                ], [
                    x + x0,
                    y,
                    z + z0
                ]);
            };
            const a = MARGIN, c = 1 - MARGIN;
            rect(a, a, c, c);
            const e = floor(cell + 1), w = floor(cell - 1), so = floor(cell + (1 << 6)), n = floor(cell - (1 << 6));
            if (e) rect(c, a, 1, c);
            if (w) rect(0, a, a, c);
            if (so) rect(a, c, c, 1);
            if (n) rect(a, 0, c, a);
            if (e && so) rect(c, c, 1, 1);
            if (w && so) rect(0, c, a, 1);
            if (e && n) rect(c, 0, 1, a);
            if (w && n) rect(0, 0, a, a);
        }
        return {
            mesh: b.build(),
            anchors
        };
    }
});
export const plazaFixture = defineGenerator({
    kind: 'plaza',
    build (s) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: 'look-plaza'
        });
        b.setColor(PALETTE.plaza).setPattern(PATTERN.paving).setInk('plaza');
        for (const cell of s.cells){
            const x = keyX(cell), y = keyY(cell) * CELL_H + LIFT, z = keyZ(cell);
            b.quad([
                x,
                y,
                z + 1
            ], [
                x + 1,
                y,
                z + 1
            ], [
                x + 1,
                y,
                z
            ], [
                x,
                y,
                z
            ]);
        }
        return {
            mesh: b.build(),
            anchors
        };
    }
});
