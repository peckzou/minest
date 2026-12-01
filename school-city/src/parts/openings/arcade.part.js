import { CELL_H } from '../../core/grid.js';
import { definePart } from '../../gen/api.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { HOUSE } from '../../style/houses.js';
import { PALETTE } from '../../style/palette.js';
export default definePart({
    feature: 'arcade',
    build (item, ctx) {
        const b = ctx.mesh();
        const id = ctx.structure?.id ?? 0;
        const host = new MeshBuilder({
            ink: id
        });
        b.setInkId(host.inkOf('arcade'));
        b.setColor(PALETTE.stoneShade).setPattern(PATTERN.stone);
        const inset = HOUSE.inset;
        const depth = 0.16;
        const pier = 0.065;
        const spring = 0.4, rise = 0.15, top = CELL_H - 0.08, cap = CELL_H - 0.02;
        const left = item.params?.left === 1, right = item.params?.right === 1;
        const xl = -0.5 - (left ? inset : 0), xr = 0.5 + (right ? inset : 0);
        const pl = left ? xl + 2 * pier : xl + pier, pr = right ? xr - 2 * pier : xr - pier;
        const pierBox = (x0, x1, capL, capR)=>{
            const skip = [
                'n',
                'bottom',
                'top'
            ];
            if (!capL) skip.push('w');
            if (!capR) skip.push('e');
            b.box([
                x0,
                0,
                depth - 0.12
            ], [
                x1,
                spring,
                depth
            ], {
                skip
            });
        };
        pierBox(xl, pl, left, true);
        pierBox(pr, xr, true, right);
        const n = 10;
        const w = (pr - pl) / 2, cx = (pl + pr) / 2;
        const archY = (x)=>spring + rise * Math.sqrt(Math.max(0, 1 - ((x - cx) / w) ** 2));
        const xs = [
            xl,
            pl
        ];
        for(let i = 1; i < n; i++)xs.push(pl + (pr - pl) * i / n);
        xs.push(pr, xr);
        for(let i = 0; i + 1 < xs.length; i++){
            const a = xs[i], c = xs[i + 1];
            const ya = a <= pl || a >= pr ? spring : archY(a), yc = c <= pl || c >= pr ? spring : archY(c);
            b.quad([
                a,
                ya,
                depth
            ], [
                c,
                yc,
                depth
            ], [
                c,
                top,
                depth
            ], [
                a,
                top,
                depth
            ]);
            if (a >= pl && c <= pr) b.quad([
                c,
                yc,
                depth
            ], [
                a,
                ya,
                depth
            ], [
                a,
                ya,
                depth - 0.12
            ], [
                c,
                yc,
                depth - 0.12
            ]);
        }
        b.with({
            color: PALETTE.white,
            pattern: PATTERN.none,
            inkId: host.inkOf('arcade-cornice')
        }, ()=>{
            const skip = [
                'n',
                'bottom'
            ];
            if (!left) skip.push('w');
            if (!right) skip.push('e');
            b.box([
                xl,
                top,
                0
            ], [
                xr,
                cap,
                depth + 0.03
            ], {
                skip
            });
            b.quad([
                xr,
                top,
                depth + 0.03
            ], [
                xl,
                top,
                depth + 0.03
            ], [
                xl,
                top,
                depth - 0.12
            ], [
                xr,
                top,
                depth - 0.12
            ]);
        });
        b.quad([
            xr,
            top,
            depth - 0.12
        ], [
            xl,
            top,
            depth - 0.12
        ], [
            xl,
            top,
            0
        ], [
            xr,
            top,
            0
        ]);
        return {
            mesh: b.build()
        };
    }
});
