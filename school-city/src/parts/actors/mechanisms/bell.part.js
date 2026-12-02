import { definePart } from '../../../gen/api.js';
import { bellShape } from '../../monuments/openings.js';
import { PALETTE } from '../../../style/palette.js';
export default definePart({
    actor: 'bell',
    build (_item, ctx) {
        const b = ctx.mesh();
        b.setColor(PALETTE.yellow).setInk('bell');
        bellShape(b);
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
