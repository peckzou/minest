import { keyX, keyY, keyZ } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { CELL_POSITIONS } from '../../resolve/plan.js';
import { BIRDS } from '../../style/birds.js';
export default defineRule({
    id: 'L12.pigeons',
    part: 'life',
    tier: 1,
    priority: 880,
    about: 'Reads: plazas, blocks standing on them, floor slots taken by props, perch sockets in or beside the plaza. Emits: pigeon actors at plaza floor slots (params index, count, plaza, spot, perch).',
    find ({ facts, dressing }) {
        const out = [];
        const taken = new Set();
        for (const p of dressing?.props ?? [])if ('cell' in p.at) taken.add(`${p.at.cell}:${p.at.pos}`);
        const perchSockets = [
            ...socketsOfType(facts, 'perch'),
            ...(dressing?.sockets ?? []).filter((s)=>s.type === 'perch')
        ];
        const usedPerch = new Set();
        for (const plaza of plazas(facts).list){
            const count = Math.min(BIRDS.pigeonMax, Math.floor(plaza.area / BIRDS.pigeonPerCells));
            const free = plaza.cells.filter((c)=>!facts.kinds.has(c));
            if (count <= 0 || free.length === 0) continue;
            const order = (c)=>hash(facts.seed, 'pigeon-spot', c);
            const spot = free.reduce((best, c)=>order(c) < order(best) || order(c) === order(best) && c < best ? c : best);
            const dist = (c)=>(keyX(c) - keyX(spot)) ** 2 + (keyZ(c) - keyZ(spot)) ** 2 + (keyY(c) - keyY(spot)) ** 2;
            const near = [
                ...free
            ].sort((a, b)=>dist(a) - dist(b) || order(a) - order(b) || a - b);
            const perches = perchSockets.filter((s)=>!usedPerch.has(s.id) && keyX(s.cell) >= plaza.box.x0 - 1 && keyX(s.cell) <= plaza.box.x1 + 1 && keyZ(s.cell) >= plaza.box.z0 - 1 && keyZ(s.cell) <= plaza.box.z1 + 1 && keyY(s.cell) >= plaza.box.y0 && keyY(s.cell) <= plaza.box.y1 + 1).slice(0, Math.ceil(count / 3));
            for (const s of perches)usedPerch.add(s.id);
            for(let i = 0; i < count; i++){
                const cell = near[i % near.length];
                const slots = [
                    ...CELL_POSITIONS
                ].sort((a, b)=>hash(facts.seed, 'pigeon-slot', cell, a) - hash(facts.seed, 'pigeon-slot', cell, b));
                const pos = slots.find((p)=>!taken.has(`${cell}:${p}`));
                if (!pos) continue;
                taken.add(`${cell}:${pos}`);
                out.push({
                    anchor: cell,
                    structure: plaza.id,
                    key: pos,
                    data: {
                        pos,
                        index: i,
                        count,
                        plaza: plaza.id,
                        spot,
                        perch: perches[i]?.id ?? ''
                    }
                });
            }
        }
        return out;
    },
    apply (c, out) {
        const d = c.data;
        out.actor({
            type: 'pigeon',
            at: {
                cell: c.anchor,
                pos: d.pos
            },
            params: {
                index: d.index,
                count: d.count,
                plaza: d.plaza,
                spot: d.spot,
                perch: d.perch
            }
        });
    }
});
