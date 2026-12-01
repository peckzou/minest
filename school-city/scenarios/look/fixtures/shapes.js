import { compose, scaling, translation } from '../../../src/core/mat4.js';
function ballProfile(rings) {
    const out = [];
    for(let i = 0; i <= rings; i++){
        const a = i / rings * Math.PI;
        out.push([
            i === 0 || i === rings ? 0 : Math.sin(a),
            -Math.cos(a)
        ]);
    }
    return out;
}
const BALL = ballProfile(8);
const SMALL_BALL = ballProfile(4);
export function blob(b, x, y, z, rx, ry = rx, rz = rx, segments = 14) {
    b.at(compose(translation(x, y, z), scaling(rx, ry, rz)), ()=>b.lathe(segments <= 6 ? SMALL_BALL : BALL, {
            segments
        }));
}
export function bead(b, x, y, z, r) {
    blob(b, x, y, z, r, r, r, 6);
}
