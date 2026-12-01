import { CELL_H, keyX, keyY, keyZ } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineGenerator, placeFeatures } from '../api.js';
import { MeshBuilder } from '../mesh.js';
import { rngOf } from '../../parts/ground/kit.js';
import { FLOOR } from '../../style/ground.js';
import { churchyardLawn, flowerGarden, herbGarden, kitchenGarden, parkLawn, reedBed, roundBed, scarecrow, sundial, wheatField } from './gardens.js';
import { linksOf } from './sheet.js';
const PLANT = {
    'flower-garden': flowerGarden,
    'kitchen-garden': kitchenGarden,
    'wheat-field': wheatField,
    'herb-garden': herbGarden,
    'reed-bed': reedBed,
    'park-lawn': parkLawn,
    churchyard: churchyardLawn
};
export const GARDEN_ROLES = Object.keys(PLANT);
export function plantGarden(b, s, plan, wheat) {
    const given = plan.roles.get(s.id)?.role;
    const role = given !== undefined && given in PLANT ? given : 'flower-garden';
    const ctx = {
        b,
        plan,
        s,
        cells: new Set(s.cells),
        links: linksOf(s, plan),
        ...wheat ? {
            wheat
        } : {}
    };
    for (const cell of s.cells)PLANT[role](ctx, cell);
    for (const f of plan.featuresByStructure.get(s.id) ?? []){
        if (f.type !== 'garden-piece' || f.cell === undefined) continue;
        const x = keyX(f.cell) + 0.5, y = keyY(f.cell) * CELL_H + FLOOR.gardenLift, z = keyZ(f.cell) + 0.5;
        const seed = hash(s.seed, f.cell, 'piece');
        if (f.variant === 'scarecrow') scarecrow(b, x, y, z, rngOf(seed));
        else if (f.variant === 'sundial') sundial(b, x, y, z);
        else roundBed(b, x, y, z, seed);
    }
}
export default defineGenerator({
    kind: 'garden',
    build (s, plan, parts) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: s.id
        });
        plantGarden(b, s, plan);
        placeFeatures(b, anchors, s, plan, parts, (f)=>f.type === 'floor-link' || f.type === 'garden-piece' ? null : undefined);
        return {
            mesh: b.build(),
            anchors
        };
    }
});
