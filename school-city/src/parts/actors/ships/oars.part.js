import { definePart } from '../../../gen/api.js';
import { stick } from '../boats/hull.js';
import { shipPaint } from './paint.js';
import { rigOf } from './rig.js';
export default definePart({
    actor: 'ship-oars',
    build (item, ctx) {
        const look = Math.abs(Math.round(item.params?.look ?? 0));
        const side = (item.params?.side ?? 1) < 0 ? -1 : 1;
        const rig = rigOf('galley', look);
        const o = rig.oars;
        const paint = shipPaint(look, 'galley');
        const b = ctx.mesh();
        b.setInk('oars');
        const inboard = 0.32;
        const blade = 0.36;
        for(let i = 0; i < o.count; i++){
            const z = o.z0 + (o.z1 - o.z0) * i / Math.max(1, o.count - 1);
            const x = side * o.x;
            const drop = 0.05 + 0.012 * (i * 7 % 3);
            const out = o.length - inboard;
            b.setColor(paint.spar);
            stick(b, [
                x - side * inboard,
                o.y + 0.07,
                z
            ], [
                x + side * (out - blade),
                o.y - drop * ((out - blade) / out),
                z
            ], 0.026);
            b.setColor(paint.upper);
            stick(b, [
                x + side * (out - blade),
                o.y - drop * ((out - blade) / out),
                z
            ], [
                x + side * out,
                o.y - drop,
                z
            ], 0.075, 0.016);
        }
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
