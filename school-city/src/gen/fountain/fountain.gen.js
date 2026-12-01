import { CELL_H, keyX, keyY, keyZ } from '../../core/grid.js';
import { multiply, rotationY, translation } from '../../core/mat4.js';
import { defineGenerator } from '../api.js';
import { MeshBuilder } from '../mesh.js';
import { rngOf } from '../../parts/ground/kit.js';
import { fountainSocketId, fountainSockets } from '../../rules/roles/ground-props.js';
import { birdbath, setBakeJets, smallBasin, stoneOf, tieredFountain, well } from './draw.js';
const DRAW = {
    'tiered-fountain': tieredFountain,
    'well': well,
    'birdbath': birdbath,
    'basin': smallBasin
};
export const FOUNTAIN_ROLES = Object.keys(DRAW);
function stance(role, r) {
    return rotationY(role === 'well' && r('turn') < 0.5 ? Math.PI / 2 : 0);
}
export function drawFountain(b, role, seed, color = 0, jets = true) {
    const r = rngOf(seed);
    const m = stance(role, r);
    let local = {};
    setBakeJets(jets);
    try {
        b.at(m, ()=>{
            local = DRAW[role](b, r, stoneOf(color));
        });
    } finally{
        setBakeJets(true);
    }
    const out = {};
    for (const name of Object.keys(local))out[name] = multiply(m, local[name]);
    return out;
}
export default defineGenerator({
    kind: 'fountain',
    build (s, plan, parts) {
        const jets = !parts.has('actor', 'water-jet');
        const anchors = {};
        const b = new MeshBuilder({
            ink: s.id
        });
        const given = plan.roles.get(s.id)?.role;
        const role = given !== undefined && given in DRAW ? given : 'basin';
        for (const cell of s.cells){
            const origin = translation(keyX(cell) + 0.5, keyY(cell) * CELL_H, keyZ(cell) + 0.5);
            let local = {};
            b.at(origin, ()=>{
                local = drawFountain(b, role, s.seed, s.color, jets);
            });
            for (const socket of fountainSockets(role)){
                const at = local[socket.name];
                if (at) anchors[fountainSocketId(cell, socket)] = multiply(origin, at);
            }
        }
        return {
            mesh: b.build(),
            anchors
        };
    }
});
