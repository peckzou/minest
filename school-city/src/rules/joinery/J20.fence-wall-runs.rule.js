import { edgeCells, keyY, neighbor, NO_CELL, SIZE_Y } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { blocked, cellsBeyond, edgeEndIsFree, joinedArms } from './edges-lib.js';
function onHouseRoof(t, c) {
    if (c === NO_CELL || t.kinds.has(c) || keyY(c) === 0) return false;
    return t.kinds.get(c - (1 << 16)) === 'house';
}
function pathBeside(t, cell, d) {
    const n = neighbor(cell, d);
    if (n === NO_CELL) return false;
    if (t.world.floors.get(n) === 'path') return true;
    const y = keyY(n);
    return y < SIZE_Y - 1 && t.world.floors.get(n + (1 << 16)) === 'path' || y > 0 && t.world.floors.get(n - (1 << 16)) === 'path';
}
export function gatePassage(t, cell, kind) {
    if (t.world.floors.get(cell) !== 'path') return null;
    const arms = joinedArms(t, cell, kind);
    let best = null;
    let bestCount = 0;
    for (const axis of [
        0,
        1
    ]){
        const a = axis, c = axis + 2;
        if (arms.some((arm)=>arm.dir === a || arm.dir === c)) continue;
        const count = (pathBeside(t, cell, a) ? 1 : 0) + (pathBeside(t, cell, c) ? 1 : 0);
        if (count > bestCount) {
            best = a;
            bestCount = count;
        }
    }
    return best;
}
export default defineRule({
    id: 'J20.fence-wall-runs',
    part: 'joinery',
    tier: 1,
    priority: 800,
    about: 'Reads: fence and wall runs, path floors under and beside them, what stands beyond the free ends of edge pieces. Emits: gate features; run-end features where an edge run meets a structure; run-inset features where a fence edge piece stands on the edge of a house roof.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'fence' && s.kind !== 'wall') continue;
            const kind = s.kind;
            for (const cell of s.cells){
                const dir = gatePassage(facts, cell, kind);
                if (dir !== null) out.push({
                    anchor: cell,
                    key: 'gate',
                    data: {
                        what: 'gate',
                        structure: s.id,
                        kind,
                        cell,
                        dir
                    }
                });
            }
            for (const edge of s.edges){
                const [a, b] = edgeCells(edge);
                if (b !== NO_CELL && facts.world.floors.get(a) === 'path' && facts.world.floors.get(b) === 'path') {
                    out.push({
                        anchor: a,
                        key: `gate${edge & 1}`,
                        data: {
                            what: 'gate',
                            structure: s.id,
                            kind,
                            edge,
                            dir: edge & 1 ? 2 : 1
                        }
                    });
                }
                if (kind === 'fence') {
                    const ra = onHouseRoof(facts, a), rb = onHouseRoof(facts, b);
                    if (ra !== rb) out.push({
                        anchor: a,
                        key: `inset${edge & 1}`,
                        data: {
                            what: 'inset',
                            structure: s.id,
                            edge,
                            side: ra ? 0 : 1
                        }
                    });
                }
                for (const end of [
                    0,
                    1
                ]){
                    if (!edgeEndIsFree(facts, edge, end, kind)) continue;
                    if (cellsBeyond(edge, end).every((c)=>blocked(facts, c))) {
                        out.push({
                            anchor: a,
                            key: `end${edge & 1}${end}`,
                            data: {
                                what: 'butt',
                                structure: s.id,
                                edge,
                                end
                            }
                        });
                    }
                }
            }
        }
        return out;
    },
    apply (c, out) {
        const d = c.data;
        if (d.what === 'gate') {
            const variant = d.kind === 'fence' ? 'picket' : 'arched';
            if (d.cell !== undefined) out.feature({
                type: 'gate',
                structure: d.structure,
                cell: d.cell,
                dir: d.dir,
                variant
            });
            else out.feature({
                type: 'gate',
                structure: d.structure,
                edge: d.edge,
                dir: d.dir,
                variant
            });
        } else if (d.what === 'inset') {
            out.feature({
                type: 'run-inset',
                structure: d.structure,
                edge: d.edge,
                params: {
                    side: d.side
                }
            });
        } else {
            out.feature({
                type: 'run-end',
                structure: d.structure,
                edge: d.edge,
                variant: 'butt',
                params: {
                    end: d.end
                }
            });
        }
    }
});
