import { CELL_H, keyX, keyY, keyZ } from '../../core/grid.js';
import { compose, scaling, translation } from '../../core/mat4.js';
import { defineGenerator } from '../api.js';
import { MeshBuilder } from '../mesh.js';
import { rngOf } from '../../parts/ground/kit.js';
import { TREE } from '../../style/ground.js';
import { companion, cypress, fruitFork, fruitTree, groveTree, palm, pine, planterTree, roundFork, roundTree, shrubbery, willow } from './species.js';
export function mixedSpecies(roll) {
    return roll < TREE.mixRound ? 'round-tree' : roll < TREE.mixRound + TREE.mixCypress ? 'cypress' : 'bush';
}
const DRAW = {
    'palm': palm,
    'willow': willow,
    'pine': pine,
    'planter-tree': planterTree,
    'fruit-tree': fruitTree,
    'grove-tree': groveTree,
    'round-tree': (b, r)=>roundTree(b, r),
    'cypress': cypress,
    'bush': shrubbery
};
export const TREE_ROLES = Object.keys(DRAW);
export function drawTree(b, species, seed, withCompanion = false) {
    const r = rngOf(seed);
    DRAW[species](b, r);
    if (withCompanion) {
        const a = r('companion-at') * 6.28;
        companion(b, (...p)=>r('companion', ...p), Math.cos(a) * 0.3, Math.sin(a) * 0.3);
    }
}
export function speciesOf(seed, role) {
    return role !== undefined && role in DRAW ? role : mixedSpecies(rngOf(seed)('species'));
}
function standing(seed, species) {
    const r = rngOf(seed);
    const loose = species === 'planter-tree' ? 0 : TREE.jitter;
    return {
        jx: (r('jx') - 0.5) * 2 * loose,
        jz: (r('jz') - 0.5) * 2 * loose,
        scale: TREE.scale * (species === 'planter-tree' ? 1 : 0.92 + r('scale') * 0.18)
    };
}
export function treeFork(seed, species) {
    const fork = species === 'fruit-tree' ? fruitFork(rngOf(seed)) : species === 'round-tree' ? roundFork(rngOf(seed)) : null;
    if (!fork) return null;
    const { jx, jz, scale } = standing(seed, species);
    return {
        at: [
            jx + fork.at[0] * scale,
            fork.at[1] * scale,
            jz + fork.at[2] * scale
        ],
        radius: fork.radius * scale
    };
}
export default defineGenerator({
    kind: 'tree',
    build (s, plan) {
        const anchors = {};
        const out = new MeshBuilder({
            ink: s.id
        });
        const given = plan.roles.get(s.id)?.role;
        for (const cell of s.cells){
            const r = rngOf(s.seed);
            const species = speciesOf(s.seed, given);
            const { jx, jz, scale } = standing(s.seed, species);
            const plain = species === 'round-tree' || species === 'cypress';
            out.at(compose(translation(keyX(cell) + 0.5 + jx, keyY(cell) * CELL_H, keyZ(cell) + 0.5 + jz), scaling(scale)), ()=>drawTree(out, species, s.seed, plain && r('companion?') < TREE.companion));
        }
        return {
            mesh: out.build(),
            anchors
        };
    }
});
