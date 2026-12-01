import { definePart } from '../../../gen/api.js';
import { PALETTE, RAMPS } from '../../../style/palette.js';
import { face, stick } from './hull.js';
import { sailboatRig } from './rig.js';
const MAIN_DEPTH = 0.1;
const JIB_DEPTH = 0.075;
const GAP = 0.003;
function cloth(b, side, nu, nv, at, belly, colorOf) {
    for (const sheet of [
        1,
        -1
    ]){
        const n = [
            sheet,
            0,
            0
        ];
        const p = (i, j)=>{
            const u = i / nu, v = j / nv;
            const q = at(u, v);
            return [
                side * belly(u, v) + sheet * GAP,
                q[1],
                q[2]
            ];
        };
        for(let j = 0; j < nv; j++){
            b.setColor(colorOf(j));
            for(let i = 0; i < nu; i++)face(b, [
                p(i, j),
                p(i + 1, j),
                p(i + 1, j + 1),
                p(i, j + 1)
            ], [
                n,
                n,
                n,
                n
            ]);
        }
    }
}
function panels(look, rows, jib) {
    const accents = [
        RAMPS.roof[0],
        RAMPS.roof[1],
        PALETTE.yellow,
        RAMPS.roof[3]
    ];
    const accent = accents[look % accents.length];
    const style = Math.floor(look / accents.length) % 3;
    if (jib) return ()=>style === 1 ? PALETTE.white : accent;
    return (row)=>{
        if (style === 0) return PALETTE.white;
        if (style === 1) return row === rows - 2 || row === rows - 1 ? accent : PALETTE.white;
        return row === 1 ? accent : PALETTE.white;
    };
}
export default definePart({
    actor: 'boat-sail',
    build (item, ctx) {
        const b = ctx.mesh();
        const rig = sailboatRig();
        const side = (item.params?.side ?? 1) < 0 ? -1 : 1;
        const look = Math.abs(Math.round(item.params?.look ?? 0));
        b.setInk('sail');
        if (item.variant === 'jib') {
            const L = rig.jibLuff * 0.96;
            const clew = rig.jibClew;
            const rows = 4;
            cloth(b, side, 3, rows, (u, v)=>{
                const ly = 0.03 + v * (L - 0.03);
                const ey = clew[1] + v * (L - clew[1]), ez = clew[2] * (1 - v) * (1 - 0.18 * v);
                return [
                    0,
                    ly + (ey - ly) * u,
                    ez * u
                ];
            }, (u, v)=>JIB_DEPTH * Math.sin(Math.PI * u ** 0.85) * (1 - v) ** 0.6, panels(look, rows, true));
        } else {
            const F = rig.foot, H = rig.luff;
            const rows = 5;
            const chord = (v)=>F * (1 - v) * (1 + 0.5 * v * (1 - v) * 1.6);
            cloth(b, side, 4, rows, (u, v)=>[
                    0,
                    0.025 + v * H + u * (1 - v) * 0.035,
                    -chord(v) * u
                ], (u, v)=>MAIN_DEPTH * Math.sin(Math.PI * u ** 0.8) * (1 - v) ** 0.55 * (0.35 + 0.65 * Math.min(1, v * 6 + 0.2)), panels(look, rows, false));
            b.with({
                color: RAMPS.wood[1],
                ink: 'boom'
            }, ()=>stick(b, [
                    0,
                    0,
                    0.01
                ], [
                    0,
                    0.03,
                    -F - 0.03
                ], 0.024));
        }
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
