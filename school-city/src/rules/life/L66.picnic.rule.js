import { DIR4, key, keyX, keyY, keyZ } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { PICNIC } from '../../style/scenes.js';
import { frontDoor, homes, navOf, steps } from './people.lib.js';
export default defineRule({
    id: 'L66.picnic',
    part: 'life',
    tier: 2,
    priority: 405,
    townWide: true,
    about: 'Reads: grass and gardens, trees, the walking graph, front doors. Emits: errand sockets picnic|spot on open grass near the houses.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const doorCells = homes(ctx).map((h)=>frontDoor(nav, h.id)).filter((d)=>d !== null).map((d)=>nav.nodes[d.node].cell);
        if (doorCells.length < 3) return [];
        const doorsteps = new Set(nav.doors.filter((d)=>d.node >= 0).map((d)=>nav.nodes[d.node].cell));
        const trees = [];
        for (const [c, k] of ctx.facts.kinds)if (k === 'tree') trees.push(c);
        const open = (c)=>{
            const n = nav.nodeAt.get(c);
            if (n === undefined || doorsteps.has(c)) return false;
            const node = nav.nodes[n];
            if (node.clutter || node.rot !== undefined || node.passage !== undefined) return false;
            const floor = ctx.facts.world.floors.get(key(keyX(c), keyY(c) - 1, keyZ(c))) ?? ctx.facts.world.floors.get(c);
            return node.surface === 'grass' && floor === undefined || node.surface === 'garden' && floor === 'garden';
        };
        const walkable = (c)=>nav.nodeAt.has(c);
        const out = [];
        for (const n of nav.nodes){
            const c = n.cell;
            if (!open(c)) continue;
            if (!DIR4.every(([dx, dz])=>walkable(key(keyX(c) + dx, keyY(c), keyZ(c) + dz)))) continue;
            let open8 = true;
            for(let dx = -1; dx <= 1 && open8; dx++)for(let dz = -1; dz <= 1 && open8; dz++){
                const k = nav.nodeAt.get(key(keyX(c) + dx, keyY(c), keyZ(c) + dz));
                if (k !== undefined && nav.nodes[k].surface !== 'grass' && nav.nodes[k].surface !== 'garden') open8 = false;
            }
            if (!open8) continue;
            const near = Math.min(...doorCells.map((d)=>steps(d, c)));
            if (near > PICNIC.reach || near < 2) continue;
            const shade = trees.some((t)=>Math.max(Math.abs(keyX(t) - keyX(c)), Math.abs(keyZ(t) - keyZ(c))) <= 2 && Math.abs(keyY(t) - keyY(c)) <= 1);
            out.push({
                cell: c,
                score: (shade ? 0 : 20) + near
            });
        }
        out.sort((a, b)=>a.score - b.score || a.cell - b.cell);
        const chosen = [];
        const seed = out[0];
        if (seed) {
            chosen.push(seed.cell);
            for (const o of out){
                if (chosen.length >= Math.round(PICNIC.blankets)) break;
                const fromSeed = Math.max(Math.abs(keyX(seed.cell) - keyX(o.cell)), Math.abs(keyZ(seed.cell) - keyZ(o.cell)));
                if (fromSeed > 3 || Math.abs(keyY(seed.cell) - keyY(o.cell)) > 0) continue;
                if (chosen.some((c)=>Math.max(Math.abs(keyX(c) - keyX(o.cell)), Math.abs(keyZ(c) - keyZ(o.cell))) < 2)) continue;
                chosen.push(o.cell);
            }
        }
        return chosen.map((cell, i)=>({
                anchor: cell,
                key: `spot${i}`,
                data: {
                    i
                }
            }));
    },
    apply (c, out) {
        out.socket({
            id: `L66.picnic@${c.anchor}:${String(c.key)}`,
            type: 'errand',
            cell: c.anchor,
            name: `picnic|spot|${c.data.i}`
        });
    }
});
