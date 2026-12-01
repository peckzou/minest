import { CELL_H } from '../../core/grid.js';
import { definePart } from '../../gen/api.js';
import { dockColors } from '../../gen/dock/wood.js';
import { PATTERN } from '../../gen/mesh.js';
import { vary } from './kit.js';
const BOARDS = 5;
const WIDTH = 0.86;
export default definePart({
    feature: 'ramp',
    build (item, ctx) {
        const b = ctx.mesh();
        const wood = dockColors(ctx.structure?.color ?? 0);
        const y = CELL_H;
        const w = WIDTH / BOARDS;
        b.setPattern(PATTERN.none).setInk('ramp');
        for(let i = 0; i < BOARDS; i++){
            const x0 = -WIDTH / 2 + i * w + 0.012, x1 = -WIDTH / 2 + (i + 1) * w - 0.012;
            const z0 = -0.08 - ctx.rand('near', i) * 0.03;
            const z1 = 0.36 + ctx.rand('far', i) * 0.2;
            const skew = (ctx.rand('skew', i) - 0.5) * 0.03;
            const h0 = 0.034, h1 = 0.02;
            const a = [
                x0,
                y + h0,
                z0
            ], bb = [
                x1,
                y + h0,
                z0
            ], c = [
                x1 + skew,
                y + h1,
                z1
            ], d = [
                x0 + skew,
                y + h1,
                z1
            ];
            const a0 = [
                x0,
                y,
                z0
            ], b0 = [
                x1,
                y,
                z0
            ], c0 = [
                x1 + skew,
                y,
                z1
            ], d0 = [
                x0 + skew,
                y,
                z1
            ];
            b.setColor(vary(wood.pale, ctx.rand('tone', i), 0.9));
            b.quad(d, c, bb, a);
            b.quad(d0, c0, c, d);
            b.quad(b0, a0, a, bb);
            b.quad(a0, d0, d, a);
            b.quad(c0, b0, bb, c);
        }
        return {
            mesh: b.build()
        };
    }
});
