import { above, CELL_H, columnIndex, keyX, keyY, keyZ, SEA_Y } from '../../core/grid.js';
import { translation } from '../../core/mat4.js';
import { defineGenerator, placeFeatures } from '../api.js';
import { MeshBuilder, PATTERN } from '../mesh.js';
import { MONUMENTS } from '../../style/monuments.js';
import { PALETTE, rampColor } from '../../style/palette.js';
import { drawPavilionColumns, pavilionLayout } from '../marble/pavilion.js';
import { drawColumn } from './column.js';
export function pillarFacts(s, plan) {
    const bottom = s.cells[0];
    const top = s.cells[s.cells.length - 1];
    const ground = plan.terrain.height[columnIndex(keyX(bottom), keyZ(bottom))];
    return {
        flared: plan.kinds.has(above(top)),
        inWater: keyY(bottom) === 0 && ground === 0,
        storeys: s.cells.length
    };
}
export default defineGenerator({
    kind: 'pillar',
    build (s, plan, parts) {
        const b = new MeshBuilder({
            ink: s.id
        });
        const anchors = {};
        const bottom = s.cells[0];
        const bay = (plan.featuresByStructure.get(s.id) ?? []).find((f)=>f.type === 'pavilion-bay');
        if (bay) {
            const p = bay.params ?? {};
            const cells = [];
            for(let i = 0; i < 16; i++)if ((p.mask ?? 0) >> i & 1) cells.push([
                (p.x0 ?? 0) + i % 4,
                (p.z0 ?? 0) + Math.floor(i / 4)
            ]);
            const top = s.cells[s.cells.length - 1];
            const pv = pavilionLayout({
                cells,
                ground: p.ground ?? keyY(bottom),
                low: p.low ?? keyY(bottom),
                level: keyY(top) + 1
            });
            drawPavilionColumns(b, pv, keyX(bottom), keyZ(bottom), rampColor('pillar', s.color), PALETTE.stoneShade);
            return {
                mesh: b.build(),
                anchors
            };
        }
        const { flared, inWater, storeys } = pillarFacts(s, plan);
        const at = translation(keyX(bottom) + 0.5, keyY(bottom) * CELL_H, keyZ(bottom) + 0.5);
        b.at(at, ()=>drawColumn(b, {
                height: storeys * CELL_H,
                radius: MONUMENTS.pillarRadius,
                swell: 0.008 + 0.012 * Math.min(storeys, 4),
                base: MONUMENTS.pillarBase,
                capital: flared ? 'flared' : 'plain',
                flare: MONUMENTS.pillarFlare,
                footing: inWater ? SEA_Y + MONUMENTS.footingRise : 0,
                color: rampColor('pillar', s.color),
                shade: PALETTE.stoneShade,
                pattern: PATTERN.marble,
                ink: ''
            }));
        placeFeatures(b, anchors, s, plan, parts);
        return {
            mesh: b.build(),
            anchors
        };
    }
});
