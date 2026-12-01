import { CELL_H, keyY } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { featuresOfType, socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { shelteredWater } from '../../resolve/facts/sheltered-water.fact.js';
const CROWN = {
    'palm': 1.15,
    'willow': 0.8,
    'pine': 0.95,
    'fruit-tree': 0.65,
    'grove-tree': 0.75,
    'round-tree': 0.75,
    'cypress': 0.95
};
export default defineRule({
    id: 'L15.characters',
    part: 'life',
    tier: 3,
    priority: 850,
    townWide: true,
    about: 'Reads: dovecote perches, tower tips and their vanes, the observatory, trees, sheltered water, scarecrows. Emits: doves, a stork, an owl, a duck, crows.',
    find ({ facts, plan, dressing }) {
        const out = [];
        const add = (anchor, key, data)=>void out.push({
                anchor,
                key,
                data
            });
        for (const s of socketsOfType(facts, 'perch')){
            if (s.structure === undefined || plan.roles.get(s.structure)?.role !== 'dovecote') continue;
            for(let i = 0; i < 3; i++)add(s.cell, `dove:${s.id}:${i}`, {
                kind: 'dove',
                at: {
                    socket: s.id
                },
                height: 0
            });
        }
        const vaned = new Set((dressing?.actors ?? []).filter((a)=>a.type === 'weathervane' && a.at && 'socket' in a.at).map((a)=>a.at.socket));
        let nest = null;
        for (const s of socketsOfType(facts, 'tower-top')){
            const role = s.structure === undefined ? undefined : plan.roles.get(s.structure)?.role;
            if (vaned.has(s.id) || role === 'dovecote' || role === 'observatory') continue;
            if (!nest || keyY(s.cell) > keyY(nest.cell) || keyY(s.cell) === keyY(nest.cell) && s.id < nest.id) nest = {
                id: s.id,
                cell: s.cell
            };
        }
        if (nest) add(nest.cell, 'stork', {
            kind: 'stork',
            at: {
                socket: nest.id
            },
            height: 0
        });
        const tip = socketsOfType(facts, 'tower-top').find((s)=>s.structure !== undefined && plan.roles.get(s.structure)?.role === 'observatory');
        if (tip) add(tip.cell, 'owl', {
            kind: 'owl',
            at: {
                socket: tip.id
            },
            height: 0
        });
        else {
            let best = null;
            for (const s of plan.structures.values()){
                const crown = CROWN[plan.roles.get(s.id)?.role ?? ''];
                if (s.kind !== 'tree' || crown === undefined || s.cells.length === 0) continue;
                const top = keyY(s.cells[0]) * CELL_H + (s.cells.length - 1) * CELL_H + crown;
                if (!best || top > best.top + 1e-9) best = {
                    cell: s.cells[0],
                    top
                };
            }
            if (best) add(best.cell, 'owl', {
                kind: 'owl',
                at: {
                    cell: best.cell,
                    pos: 'c'
                },
                height: Math.round((best.top - keyY(best.cell) * CELL_H) * 100) / 100
            });
        }
        const water = shelteredWater(facts).cells;
        if (water.length >= 4) {
            const c = water[Math.floor(water.length / 2)];
            add(c, 'duck', {
                kind: 'duck',
                at: {
                    cell: c,
                    pos: 'c'
                },
                height: 0
            });
        }
        for (const f of featuresOfType(facts, 'garden-piece')){
            if (f.variant !== 'scarecrow' || f.cell === undefined) continue;
            add(f.cell, `crow:${f.id}`, {
                kind: 'crow',
                at: {
                    cell: f.cell,
                    pos: 'c'
                },
                height: 0.62
            });
        }
        return out;
    },
    apply (c, out) {
        out.actor({
            type: 'small-bird',
            variant: c.data.kind,
            at: c.data.at,
            params: {
                height: c.data.height
            }
        });
    }
});
