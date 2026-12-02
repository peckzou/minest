import { above, DIR4, keyX, keyZ, opposite } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { portCell, portColumn, portPlanOf, portRules, quayWallsOf } from '../roles/port-shape.js';
function cornerPos(sx, sz) {
    return `${sz < 0 ? 'n' : 's'}${sx < 0 ? 'w' : 'e'}`;
}
export function mastCorner(p, end) {
    const [ax, az] = DIR4[p.along], [lx, lz] = DIR4[p.landward];
    return [
        Math.sign(lx + end * ax),
        Math.sign(lz + end * az)
    ];
}
export default defineRule({
    id: 'J23-P.port-deck',
    part: 'joinery',
    tier: 2,
    priority: 765,
    about: 'Reads: port roles, dock cells and what stands on them. Claims: the office’s deck cell, each mast’s corner. Emits: port-deck, port-office (socket flag-mount), port-mast (socket perch).',
    find ({ facts, plan }) {
        const out = [];
        const walls = quayWallsOf({
            structureAt: facts.structureAt,
            roles: plan.roles
        });
        for (const s of facts.structures.values()){
            if (s.kind !== 'dock' || plan.roles.get(s.id)?.role !== 'port') continue;
            const pp = portPlanOf(facts, s.cells, portRules(), walls);
            if (!pp) continue;
            const { port, yard } = pp;
            out.push({
                anchor: portCell(port, 0, port.depth - 1),
                structure: s.id,
                key: 'deck',
                data: {
                    what: 'deck',
                    port
                }
            });
            if (yard.office) out.push({
                anchor: portCell(port, yard.office.i, yard.office.r),
                structure: s.id,
                key: 'office',
                data: {
                    what: 'office',
                    dir: port.seaward
                }
            });
            yard.masts.forEach((m, k)=>{
                const [cx, cz] = mastCorner(port, m.end);
                out.push({
                    anchor: portCell(port, m.i, m.r),
                    structure: s.id,
                    key: `mast${k}`,
                    data: {
                        what: 'mast',
                        cx,
                        cz,
                        pos: cornerPos(cx, cz)
                    }
                });
            });
        }
        return out;
    },
    claims (c) {
        const deck = above(c.anchor);
        if (c.data.what === 'office') return slot.cell(deck);
        if (c.data.what === 'mast') return [
            slot.custom('J23-P', 'mast', deck, c.data.pos)
        ];
        return [];
    },
    apply (c, out) {
        const structure = c.structure;
        const cell = c.anchor;
        const d = c.data;
        if (d.what === 'deck') {
            const [x0, z0] = portColumn(d.port, 0, 0);
            out.feature({
                type: 'port-deck',
                structure,
                cell,
                params: {
                    landward: d.port.landward,
                    length: d.port.length,
                    depth: d.port.depth,
                    dx: x0 - keyX(cell),
                    dz: z0 - keyZ(cell)
                }
            });
        } else if (d.what === 'office') {
            const id = out.feature({
                type: 'port-office',
                structure,
                cell,
                dir: d.dir
            });
            out.socket({
                type: 'flag-mount',
                owner: id,
                structure,
                cell,
                dir: opposite(d.dir)
            });
        } else {
            const id = out.feature({
                type: 'port-mast',
                structure,
                cell,
                params: {
                    cx: d.cx,
                    cz: d.cz
                }
            });
            out.socket({
                type: 'perch',
                owner: id,
                structure,
                cell
            });
        }
    }
});
