import { opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { otherEnd } from '../../resolve/nav.js';
import { PEOPLE } from '../../style/people.js';
import { frontDoor, homes, navOf, toward } from './people.lib.js';
const SPOTS = 3;
export default defineRule({
    id: 'L32.stranded',
    part: 'life',
    tier: 2,
    priority: 680,
    about: 'Reads: the walking graph (connected parts, floors), front doors. Emits: haunt-stoop sockets within two links of the door of each home that reaches no floor.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const out = [];
        for (const s of homes(ctx)){
            const door = frontDoor(nav, s.id);
            if (!door || nav.partFloors[nav.part[door.node]] > 0) continue;
            const doorCell = nav.nodes[door.node].cell;
            out.push({
                anchor: doorCell,
                key: `step${s.id}`,
                structure: s.id,
                data: {
                    home: s.id,
                    step: true,
                    door: door.cell
                }
            });
            const depth = new Map([
                [
                    door.node,
                    0
                ]
            ]);
            const queue = [
                door.node
            ];
            for(let i = 0; i < queue.length; i++){
                const n = queue[i];
                const d = depth.get(n);
                if (d >= PEOPLE.strandedReach) continue;
                for(let k = nav.linkStart[n]; k < nav.linkStart[n + 1]; k++){
                    const link = nav.links[nav.linkOf[k]];
                    const o = otherEnd(link, n);
                    if (link.via === 'interior' || depth.has(o)) continue;
                    depth.set(o, d + 1);
                    queue.push(o);
                }
            }
            const near = queue.slice(1).filter((n)=>nav.nodes[n].rot === undefined && nav.nodes[n].passage === undefined).sort((a, b)=>hash(ctx.seed, 'stoop', s.id, nav.nodes[a].cell) - hash(ctx.seed, 'stoop', s.id, nav.nodes[b].cell)).slice(0, SPOTS);
            for (const n of near)out.push({
                anchor: nav.nodes[n].cell,
                key: `pot${s.id}`,
                structure: s.id,
                data: {
                    home: s.id,
                    step: false,
                    door: door.cell
                }
            });
        }
        return out;
    },
    apply (c, out) {
        const { home, step, door } = c.data;
        const face = toward(c.anchor, door);
        out.socket({
            type: 'haunt-stoop',
            cell: c.anchor,
            dir: step ? opposite(face) : face,
            structure: home,
            name: step ? 'step' : 'pot'
        });
    }
});
