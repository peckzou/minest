import { definePart } from '../../../gen/api.js';
import { dockColors } from '../../../gen/dock/wood.js';
import { stick } from './hull.js';
export default definePart({
    actor: 'mooring-line',
    build (_item, ctx) {
        const b = ctx.mesh();
        b.setColor(dockColors(0).rope).setInk('rope');
        stick(b, [
            0,
            0,
            0
        ], [
            1,
            0,
            0
        ], 0.02);
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
