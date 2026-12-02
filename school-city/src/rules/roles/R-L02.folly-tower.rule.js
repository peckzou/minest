import { above, columnIndex, inColumnBounds, keyX, keyZ } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
export const FOLLY_REACH = 6;
export function inland(t, s) {
    const x0 = keyX(s.cells[0]), z0 = keyZ(s.cells[0]);
    for(let dz = -FOLLY_REACH; dz <= FOLLY_REACH; dz++){
        for(let dx = -FOLLY_REACH; dx <= FOLLY_REACH; dx++){
            const x = x0 + dx, z = z0 + dz;
            if (!inColumnBounds(x, z) || t.height[columnIndex(x, z)] === 0) return false;
        }
    }
    return true;
}
export default defineRule({
    id: 'R-L02.folly-tower',
    part: 'roles',
    tier: 2,
    priority: 7995,
    about: 'Reads: lighthouse structures, the terrain within 6 of their foot. Emits: role folly-tower; cap/belvedere (sockets tower-top, flag-mount) and a gallery (sockets flag-mount, perch) on the top cell when nothing stands on it.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values())if (s.kind === 'lighthouse' && inland(plan.terrain, s)) out.push({
            anchor: s.cells[0],
            structure: s.id
        });
        return out;
    },
    apply (c, out, { plan }) {
        const s = plan.structures.get(c.structure);
        const top = s.cells[s.cells.length - 1];
        out.role(s.id, 'folly-tower');
        if (s.cells.length >= 6) {
            out.tag(s.id, 'second-gallery');
            const mid = s.cells[Math.floor(s.cells.length / 2)];
            const g2 = out.feature({
                type: 'gallery',
                structure: s.id,
                cell: mid
            });
            out.socket({
                type: 'flag-mount',
                owner: g2,
                cell: mid,
                structure: s.id
            });
            out.socket({
                type: 'perch',
                owner: g2,
                cell: mid,
                structure: s.id
            });
        }
        if (plan.kinds.has(above(top))) return;
        const cap = out.feature({
            type: 'cap',
            variant: 'belvedere',
            structure: s.id,
            cell: top
        });
        out.socket({
            type: 'tower-top',
            owner: cap,
            cell: top,
            structure: s.id
        });
        out.socket({
            type: 'flag-mount',
            owner: cap,
            cell: top,
            structure: s.id
        });
        const g = out.feature({
            type: 'gallery',
            structure: s.id,
            cell: top
        });
        out.socket({
            type: 'flag-mount',
            owner: g,
            cell: top,
            structure: s.id
        });
        out.socket({
            type: 'perch',
            owner: g,
            cell: top,
            structure: s.id
        });
    }
});
