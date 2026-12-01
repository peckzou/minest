import { definePart } from '../../../gen/api.js';
import { mistPuff } from '../kit.js';
export default definePart({
    actor: 'smoke',
    build (_item, ctx) {
        const b = ctx.mesh();
        mistPuff(b, 0);
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
