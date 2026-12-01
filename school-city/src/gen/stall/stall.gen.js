import { CELL_H, keyX, keyY, keyZ, S } from '../../core/grid.js';
import { translation } from '../../core/mat4.js';
import { defineGenerator } from '../api.js';
import { MeshBuilder } from '../mesh.js';
import { goodsAt, readFront, readGoods } from '../../rules/roles/ground-props.js';
import { drawStall } from './draw.js';
export const STALL_ROLES = [
    'market-stall',
    'fish-stall',
    'flower-stall'
];
export default defineGenerator({
    kind: 'stall',
    build (s, plan) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: s.id
        });
        const given = plan.roles.get(s.id)?.role;
        const role = given !== undefined && STALL_ROLES.includes(given) ? given : 'market-stall';
        const tags = plan.tags.get(s.id);
        for (const cell of s.cells){
            b.at(translation(keyX(cell) + 0.5, keyY(cell) * CELL_H, keyZ(cell) + 0.5), ()=>drawStall(b, {
                    role,
                    goods: readGoods(tags) ?? goodsAt(plan.world.seed, cell),
                    front: readFront(tags) ?? S,
                    seed: s.seed,
                    color: s.color
                }));
        }
        return {
            mesh: b.build(),
            anchors
        };
    }
});
