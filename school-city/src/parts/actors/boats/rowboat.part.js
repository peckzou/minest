import { definePart } from '../../../gen/api.js';
import { BOATS } from '../../../style/boats.js';
import { PALETTE } from '../../../style/palette.js';
import { drawHull, hullShape, stick, thwart } from './hull.js';
import { boatPaint } from './paint.js';
export function rowboatSpec() {
    return {
        length: BOATS.rowLength,
        beam: BOATS.rowBeam,
        freeboard: 0.085,
        bowRise: 0.06,
        sternRise: 0.02,
        draft: 0.05,
        widest: 0.42,
        transom: 0.7,
        bowPoint: 1,
        stemRake: 0.4,
        transomRake: 0.14,
        round: 0.38,
        vee: 0.85,
        skin: 0.022,
        strake: 0.03,
        boot: 0.016,
        sole: 0.012,
        stations: 9
    };
}
export function rowboatBow() {
    return hullShape(rowboatSpec()).stemHead;
}
export default definePart({
    actor: 'rowboat',
    build (item, ctx) {
        const b = ctx.mesh();
        const paint = boatPaint(item.params?.look);
        const hull = drawHull(b, rowboatSpec(), paint);
        b.with({
            color: paint.seat,
            ink: 'thwarts'
        }, ()=>{
            for (const t of [
                0.36,
                0.62
            ])thwart(b, hull, t, 0.075, hull.sheer(t) - 0.026);
            thwart(b, hull, 0.085, 0.085, hull.sheer(0.085) - 0.026);
        });
        b.with({
            ink: 'oars'
        }, ()=>{
            const y = hull.sheer(0.5) - 0.014;
            for (const side of [
                -1,
                1
            ]){
                const skew = (ctx.rand('oar', side) - 0.5) * 0.025;
                const aft = [
                    side * 0.05 + skew,
                    y,
                    hull.z(0.2, y)
                ];
                const neck = [
                    side * 0.036,
                    y + 0.004,
                    hull.z(0.68, y)
                ];
                const tip = [
                    side * 0.026,
                    y + 0.006,
                    hull.z(0.84, y)
                ];
                b.setColor(paint.spar);
                stick(b, aft, neck, 0.018);
                b.setColor(PALETTE.white);
                stick(b, neck, tip, 0.04, 0.012);
            }
        });
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
