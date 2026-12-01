import { scaling } from '../../core/mat4.js';
import { definePart } from '../../gen/api.js';
import { emptyMesh } from '../../gen/mesh.js';
import { assemblePerson, buildPerson, lookOf } from './person.js';
import { poseOf, rigMatrices } from './pose.js';
export default definePart({
    actor: 'resident',
    build (item, ctx) {
        if (item.variant === 'indoors') return {
            mesh: emptyMesh()
        };
        const look = lookOf(item.params?.look ?? ctx.seed, item.variant === 'child');
        const m = rigMatrices(look, poseOf('stand', 0));
        const b = ctx.mesh();
        b.at(scaling(look.scale), ()=>assemblePerson(buildPerson(look, item.id), [
                0,
                1,
                2,
                3,
                4
            ].map((i)=>m.subarray(i * 16, i * 16 + 16)), b));
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
