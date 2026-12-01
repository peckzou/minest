import { definePart } from '../../gen/api.js';
import { BIKE_PAINT, drawBike, leaningAt } from '../people/bike.js';
export function doorBikeSpot(steps) {
    const out = 0.17 + Math.max(0, steps) * 0.1;
    return {
        x: 0.36,
        z: -(out + 0.2) + 0.075
    };
}
export const doorBike = definePart({
    prop: 'door-bike',
    build (item, ctx) {
        const b = ctx.mesh();
        const p = item.params ?? {};
        const at = doorBikeSpot(p.steps ?? 0);
        b.at(leaningAt(at.x, at.z), ()=>drawBike(b, BIKE_PAINT[(p.paint ?? 0) % BIKE_PAINT.length]));
        return {
            mesh: b.build()
        };
    }
});
