import { definePart } from '../../gen/api.js';
import { dockColors } from '../../gen/dock/wood.js';
import { SLOT_INSET } from '../../gen/frames.js';
import { PATTERN } from '../../gen/mesh.js';
const LINE = -(0.5 - SLOT_INSET);
export default definePart({
    prop: 'slip-rail',
    build (item, ctx) {
        const b = ctx.mesh();
        const wood = dockColors(item.params?.color ?? 0);
        b.with({
            color: wood.frame,
            pattern: PATTERN.timber,
            ink: 'kerb'
        }, ()=>b.box([
                -0.5,
                0,
                LINE + 0.004
            ], [
                0.5,
                0.06,
                LINE + 0.07
            ], {
                skip: [
                    'bottom'
                ]
            }));
        b.with({
            color: wood.pale,
            pattern: PATTERN.none,
            ink: 'kerb-top'
        }, ()=>b.box([
                -0.5,
                0.06,
                LINE + 0.012
            ], [
                0.5,
                0.068,
                LINE + 0.062
            ], {
                skip: [
                    'bottom'
                ]
            }));
        return {
            mesh: b.build()
        };
    }
});
