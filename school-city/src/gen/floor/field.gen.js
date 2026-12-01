import { CELL_H, keyX, keyY, keyZ, neighbor } from '../../core/grid.js';
import { defineGenerator, placeFeatures } from '../api.js';
import { MeshBuilder, PATTERN } from '../mesh.js';
import { fieldCourtOf, FIELD_LIFT } from '../../rules/roles/field.lib.js';
import { COURT } from '../../style/field.js';
import { MARKINGS } from './courts.js';
import { cellSlab } from './sheet.js';
const RUNOFF = {
    'basketball-court': COURT.hardRunoff,
    'tennis-court': COURT.clayRunoff,
    'football-pitch': COURT.grass,
    'bowling-green': COURT.ditch,
    'croquet-lawn': COURT.grass,
    'boules-court': COURT.timber,
    'running-track': COURT.grass,
    'kickabout-green': COURT.grass
};
export default defineGenerator({
    kind: 'field',
    build (s, plan, parts) {
        const anchors = {};
        const b = new MeshBuilder({
            ink: s.id
        });
        const cells = new Set(s.cells);
        const court = fieldCourtOf(plan, s, CELL_H);
        const r = court?.rect;
        const inRect = (c)=>!!r && keyX(c) >= r.x0 && keyX(c) < r.x0 + r.w && keyZ(c) >= r.z0 && keyZ(c) < r.z0 + r.d;
        const runoff = court ? court.role === 'tennis-court' && court.surface === 'grass' ? COURT.grass : RUNOFF[court.role] : COURT.grass;
        b.setInk('field');
        for (const cell of s.cells){
            const y0 = keyY(cell) * CELL_H;
            const here = (d)=>cells.has(neighbor(cell, d));
            const color = inRect(cell) ? runoff : COURT.grass;
            const grassy = color === COURT.grass;
            b.with({
                color,
                pattern: grassy ? PATTERN.grass : PATTERN.sand
            }, ()=>cellSlab(b, cell, here, {
                    y0,
                    y1: y0 + FIELD_LIFT,
                    round: COURT.round
                }));
        }
        if (court) {
            b.setInk('field');
            MARKINGS[court.role]({
                b,
                c: court,
                seed: s.seed,
                y: court.y
            });
        }
        placeFeatures(b, anchors, s, plan, parts, (f)=>f.type === 'field-court' || f.type === 'floor-link' ? null : undefined);
        return {
            mesh: b.build(),
            anchors
        };
    }
});
