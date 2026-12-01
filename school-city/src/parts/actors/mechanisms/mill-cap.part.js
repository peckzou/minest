import { invertAffine } from '../../../core/mat4.js';
import { definePart } from '../../../gen/api.js';
import { capRoof, hubInNeck, millCap } from '../../../gen/windmill/cap.js';
import { WINDMILL } from '../../../style/houses.js';
export default definePart({
    actor: 'mill-cap',
    build (item, ctx) {
        const b = ctx.mesh();
        const seed = item.home === undefined ? 0 : ctx.plan.structures.get(item.home)?.seed ?? 0;
        b.at(invertAffine(hubInNeck(WINDMILL.neckR)), ()=>millCap(b, WINDMILL.neckR, capRoof(seed)));
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
